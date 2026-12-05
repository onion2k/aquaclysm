// Holds the game on a phone, as far as a phone can be held without one: Playwright's phone
// emulation (a touch screen, a coarse pointer, twice the pixels), in dry mode, at 667 by 375 and
// 844 by 390 CSS pixels.
//
// THIS IS AN EMULATED PHONE. It measures boxes, sends touches and reads the game's state. It
// cannot say how the game feels in a hand, whether a thumb finds a button without looking, how
// a buzz feels, or how fast a phone's GPU runs the liquid: the liquid is not run at all here.
// What only a phone can say is written for the user at the end of plans/finish.md.
//
//   node tools/phone.mjs                   the checks, about a minute
//   node tools/phone.mjs --only story      the story's section alone (a page's SKIP plate, the title's STORY plate, the gallery's BACK and arrows)
//   node tools/phone.mjs --shots tmp/phone  and pictures of play (the down button showing), the
//                                          title, pause and the portrait card, at both sizes
//
// What it checks:
//   - every on-screen button, at both sizes, with no notch, a notch on the left and one on the
//     right (the safe area emulated): at least 48 pixels each way, inside the safe area, over no
//     other button, over none of the readouts (the band they are kept to and every pixel they
//     drew), the down burn's middle between 56 and 96 pixels from the jet's, over it, and the placing
//     control's between 72 and 100, level with it and to its left; the
//     readouts inside the safe area; no button over the player where they stand at the start of
//     each level; and the share of the picture the buttons cover, said, not judged
//   - left, right, jet, down and place held at once by five touches, each let go on its own
//   - the placing control's button not there in a level with no block, there once the game wants it,
//     and a thumb on it holds the control
//   - the down burn's button shown only while the game wants it: standing on level two's thin ice
//     and not on the rock beside it
//   - the title, the pause and the cleared screen, worked by taps alone at both sizes with the notch
//     on either side or none: each button does what it says (a level starts, a shut one says what
//     opens it, RESUME, RESTART, SETTINGS, MENU, AGAIN, NEXT), a tap on nothing does nothing, only
//     pause is on the screen in play; the help (its HELP plate beside the settings entry on the title and under the readouts' band on the pause,
//     its three targets, every page turned by thumb and left by BACK, and the pause it goes back to unresumed); and every thing drawn to be touched on the title, the settings
//     screen (from the title and from the pause, and with its controls line and list once a key is
//     pressed), the pause and the cleared screen, measured as its target: 48 pixels each way at the
//     least, inside the safe area, and none over another
//   - the story (plans/story.md): a page's SKIP plate, the title's STORY plate (only once a page is seen, to the right of HELP, its target meeting HELP's and never over it)
//     and the gallery's BACK and two arrows, at both sizes and each notch, every one 48 CSS pixels each way at the least, inside the safe area and over no other,
//     each worked by thumb
//   - ten made-up levels on the title: six at once, paged by its arrows, and a stroke turning nothing
//   - one page with the liquid and the post pass on (the CPU adapter, which waits for a slot): a
//     real tap on a level's button starts it, and on NEXT plays the next level
//   - turned upright: the card, the game paused behind it with its clock stood still, and on
//     turning back the game going on from where it was; a pause by hand stays a pause
//   - the governor starting a tier lower on a phone, raised by quick frames, and held by ?quality
//   - the page served from a sub-path, nothing asked for outside it, and the manifest and its
//     icons right for a start from the home screen, the icons the pixel icon in whole pixels
//
// It exits non-zero when anything fails.
import './steady.mjs';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { open } from './browser.mjs';
import { serve } from '../serve.mjs';
import { HUD } from '../src/hud.js';
import { T } from '../src/tuning.js';
import { LEVELS, EVERY } from '../src/levels/index.js';
import { PER_PAGE } from '../src/shell.js';
import { PAGES } from '../src/help-screen.js';

const from = process.env.PLAYWRIGHT_FROM ?? join(homedir(), 'projects/artshape-game-template/');
const need = createRequire(from.endsWith('/') ? from : from + '/');
const { chromium } = need('playwright');
const { PNG } = need('pngjs');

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

const SIZES = [
  { width: 667, height: 375 },
  { width: 844, height: 390 },
];
const PHONE = { hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
// A notch, as a phone of 844 by 390 reports it held on its side: 47 pixels on the notch's side
// and 21 at the foot for the home bar.
const NOTCH = 47;
const FOOT = 21;
const SIDES = { none: { left: 0, right: 0, top: 0, bottom: 0 }, left: { left: NOTCH, right: 0, top: 0, bottom: FOOT }, right: { left: 0, right: NOTCH, top: 0, bottom: FOOT } };
const SMALLEST = 48;
const REACH = [56, 96];
// The placing control's middle is this far from the jet's, level with it, to its left.
const BESIDE = [72, 100];
// Every control the game may want shown, wanted: the down burn and the placing control held so, since
// the game works out the first each step from where the player is, and the second is a block's to want.
const WANT = () => {
  for (const name of ['down', 'place']) Object.defineProperty(sluice.game.wants, name, { get: () => true, set() {}, configurable: true, enumerable: true });
};
const STEER = ['left', 'right', 'jet', 'down', 'place'];

const phone = (size, more = {}) => open({ mode: 'dry', viewport: size, context: PHONE, ...more });
const insets = async (page, inset) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: inset });
  await page.waitForTimeout(150);
  return cdp;
};
const frames = (page, n = 2) => page.evaluate((n) => new Promise((done) => {
  const next = () => (n-- <= 0 ? done() : requestAnimationFrame(next));
  next();
}), n);
const middle = (b) => [b.x + b.width / 2, b.y + b.height / 2];
const meet = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const r1 = (v) => Math.round(v * 10) / 10;
const boxText = (b) => `${r1(b.width)}x${r1(b.height)} at ${r1(b.x)},${r1(b.y)}`;

// Every on-screen button that is shown, by its id, with its box in CSS pixels.
const buttons = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('#touch button')]
      .filter((el) => {
        const s = getComputedStyle(el);
        return !el.hidden && s.display !== 'none' && s.visibility === 'visible' && s.pointerEvents !== 'none' && Number(s.opacity) > 0;
      })
      .map((el) => {
        const r = el.getBoundingClientRect();
        return { id: el.id, x: r.x, y: r.y, width: r.width, height: r.height };
      }),
  );
// The readouts' layer on screen, and every pixel drawn on it, as boxes in CSS pixels.
const readouts = (page) =>
  page.evaluate(() => {
    const c = document.getElementById('hud');
    const r = document.getElementById('frame').getBoundingClientRect();
    const k = r.width / c.width;
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const drawn = [];
    for (let y = 0; y < c.height; y++)
      for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 0) drawn.push({ x: r.x + x * k, y: r.y + y * k, width: k, height: k });
    return { frame: { x: r.x, y: r.y, width: r.width, height: r.height }, k, drawn };
  });
// A box in the readouts' pixels, in CSS pixels.
const toScreen = (frame, k, b) => ({ x: frame.x + b.x * k, y: frame.y + b.y * k, width: b.w * k, height: b.h * k });

const tapAt = (page, b) => page.touchscreen.tap(...middle(b));

// The readouts' layer on screen: its box in CSS pixels, and CSS pixels to one of its own. It is
// measured on the frame, which every layer fills: with the post pass on, the readouts' own canvas is
// hidden and has no box.
const frameOf = (page) =>
  page.evaluate(() => {
    const c = document.getElementById('hud');
    const r = document.getElementById('frame').getBoundingClientRect();
    return { frame: { x: r.x, y: r.y, width: r.width, height: r.height }, k: r.width / c.width };
  });
// What the readouts drew to be touched, after a frame or two, in their own pixels.
const drawnTargets = (read) => read(async () => (await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))), sluice.title.targets));
const nameOf = (on) => (typeof on === 'string' ? on : JSON.stringify(on));
// Two boxes that share more than an edge (a hundredth of a pixel is an edge).
const over = (a, b) => a.x < b.x + b.width - 0.01 && b.x < a.x + a.width - 0.01 && a.y < b.y + b.height - 0.01 && b.y < a.y + a.height - 0.01;
// Holds that every thing drawn to be touched on this screen is a thumb's target: 48 CSS pixels each
// way at the least, measured as its target, and over no other; and that there are at least `want`
// of them. Gives back the targets, in CSS pixels, and keeps the smallest for the table.
const thumbTable = [];
// The safe area of the page being walked, in CSS pixels, when there is one to hold the targets to.
let safeNow = null;
async function thumbs(where, screen, tool, want) {
  const { frame, k } = await frameOf(tool.page);
  const list = (await drawnTargets(tool.read)).map((t) => ({ on: t.on, ...toScreen(frame, k, t) }));
  const small = list.filter((b) => b.width < SMALLEST || b.height < SMALLEST);
  const both = [];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (over(list[i], list[j])) both.push(`${nameOf(list[i].on)} and ${nameOf(list[j].on)}`);
  const w = Math.min(...list.map((b) => b.width));
  const h = Math.min(...list.map((b) => b.height));
  // Drawn inside the safe area: a target may reach a hair past its drawing, so the drawing's box,
  // the target less its reach, is held to it.
  const r = HUD.reach * (await frameOf(tool.page)).k;
  const out = safeNow ? list.filter((b) => b.x + r < safeNow.x - 0.01 || b.y + r < safeNow.y - 0.01 || b.x + b.width - r > safeNow.right + 0.01 || b.y + b.height - r > safeNow.bottom + 0.01) : [];
  thumbTable.push(`${where.padEnd(18)} ${screen.padEnd(30)} ${String(list.length).padStart(2)} targets, the narrowest ${r1(w)} and the shortest ${r1(h)}`);
  check(
    `${where}: on ${screen}, every thing to be touched is ${SMALLEST} pixels each way at the least, inside the safe area, and none is over another`,
    list.length >= want && small.length === 0 && both.length === 0 && out.length === 0,
    `${list.length} of ${want} or more; narrowest ${r1(w)}, shortest ${r1(h)}${small.length ? '; small: ' + small.map((b) => `${nameOf(b.on)} ${boxText(b)}`).join('; ') : ''}${both.length ? '; over each other: ' + both.join('; ') : ''}${out.length ? '; outside the safe area: ' + out.map((b) => `${nameOf(b.on)} ${boxText(b)}`).join('; ') : ''}`,
  );
  return list;
}
const targetBox = async (tool, test) => {
  const { frame, k } = await frameOf(tool.page);
  const t = (await drawnTargets(tool.read)).find(test);
  return t && toScreen(frame, k, t);
};

console.log('-- the story: its page, its STORY plate and its gallery, at both sizes, with a notch on either side or none');
{
  const KEY = 'sluice.story.v1';
  for (const size of SIZES) {
    for (const [side, inset] of Object.entries(SIDES)) {
      const where = `${size.width}x${size.height}${side === 'none' ? '' : `, notch ${side}`}`;
      const tool = await phone(size, { title: true });
      const { page, read } = tool;
      // Nothing seen: no STORY plate. Then three pages seen (kept in no order), the page read again.
      await insets(page, inset);
      await page.waitForTimeout(500);
      safeNow = { x: inset.left, y: inset.top, right: size.width - inset.right, bottom: size.height - inset.bottom };
      check(`${where}: with no page seen the title has no STORY plate`, !(await targetBox(tool, (t) => t.on?.story === 'open')));
      await read((k) => localStorage.setItem(k, JSON.stringify({ v: 1, seen: ['ending', 'arrival', 'coldstore'] })), KEY);
      await page.reload();
      await page.waitForFunction(() => window.sluice, null, { timeout: 30000 });
      await insets(page, inset);
      await page.waitForTimeout(600);
      const tapOn = async (test, what) => {
        const box = await targetBox(tool, test);
        if (!box) return check(`${where}: there is ${what} to tap`, false);
        await tapAt(page, box);
        await frames(page);
      };
      const listed = Math.min(LEVELS.length, PER_PAGE);
      await thumbs(where, 'the title with the STORY plate', tool, listed + 4);
      const plate = await targetBox(tool, (t) => t.on?.story === 'open');
      const help = await targetBox(tool, (t) => t.on?.help === 'open');
      const gear = await targetBox(tool, (t) => t.on?.settings === 'open');
      const gap = plate && help ? plate.x - (help.x + help.width) : NaN;
      say(`${where}: the STORY target ${plate ? boxText(plate) : 'none'}, the HELP target ${help ? boxText(help) : 'none'}, ${r1(gap)} CSS pixels between them`);
      check(`${where}: the STORY plate's target is ${SMALLEST} pixels each way at the least, level with the HELP and settings entries, to the right of HELP and not over it`, !!plate && !!help && !!gear && plate.width >= SMALLEST && plate.height >= SMALLEST && Math.abs(plate.y - help.y) < 1 && Math.abs(plate.y - gear.y) < 1 && Math.abs(plate.height - help.height) < 1 && gap >= -0.01, plate ? `gap ${r1(gap)}` : 'none');
      const where_ = () => read(() => ({ ...sluice.story, shell: sluice.shell.state, level: sluice.level.id, time: sluice.game.time }));
      await tapOn((t) => t.on?.story === 'open', 'the STORY plate');
      let g = await where_();
      check(`${where}: a tap on it opens the gallery at the first page seen, the title not started`, g.open && g.id === 'arrival' && g.index === 0 && g.list.length === 3 && g.shell === 'title' && g.level === 'one' && g.time === 0, JSON.stringify({ id: g.id, index: g.index, list: g.list, shell: g.shell }));
      await page.waitForTimeout(600);
      const list = await thumbs(where, 'the gallery', tool, 3);
      check(`${where}: the gallery draws BACK, the arrow back and the arrow on, and no more`, list.map((b) => nameOf(b.on)).join(' ') === '{"comic":"skip"} {"comic":{"turn":-1}} {"comic":{"turn":1}}', list.map((b) => nameOf(b.on)).join(' '));
      if (shots && side === 'none') await tool.shot(`${shots}/gallery-${where}.png`);
      await tapOn((t) => t.on?.comic?.turn === 1, 'the arrow on');
      g = await where_();
      check(`${where}: a tap on the arrow on turns to the next page seen`, g.id === 'coldstore' && g.index === 1, g.id);
      await page.waitForTimeout(600);
      await tapOn((t) => t.on?.comic === 'skip', 'BACK');
      g = await where_();
      check(`${where}: a tap on BACK leaves it for the title, not started`, !g.open && g.shell === 'title' && g.level === 'one' && g.time === 0, JSON.stringify({ open: g.open, shell: g.shell }));
      // A page told at its turn, with its SKIP plate: one target, as big as a thumb, inside the safe area.
      await read(() => sluice.tell('arrival'));
      await page.waitForTimeout(700);
      await thumbs(where, 'a page of the story', tool, 1);
      await tapOn((t) => t.on?.comic === 'skip', 'the SKIP plate');
      g = await where_();
      check(`${where}: a tap on SKIP leaves it`, !g.open && g.shell === 'title', JSON.stringify({ open: g.open, shell: g.shell }));
      check(`${where}: no errors`, tool.errors.length === 0, tool.errors.join(' | '));
      await tool.close();
    }
  }
}
if (arg('--only') === 'story') {
  console.log(failed ? `\n${failed} FAILED` : '\nthe story holds');
  process.exit(failed ? 1 : 0);
}

console.log('-- every button, at both sizes, with a notch on either side or none');
const table = [];
for (const size of SIZES) {
  const tool = await phone(size);
  const { page, read } = tool;
  await read(WANT);
  await frames(page, 4);
  for (const [side, inset] of Object.entries(SIDES)) {
    const cdp = await insets(page, inset);
    await frames(page, 3);
    const at = `${size.width}x${size.height}, notch ${side}`;
    const list = await buttons(page);
    const ids = list.map((b) => b.id).sort().join(',');
    check(`${at}: in play the steering and pause are the only buttons, with the down burn and the placing control wanted`, ids === 'down,jet,left,pause,place,right', ids);
    const safe = { x: inset.left, y: inset.top, right: size.width - inset.right, bottom: size.height - inset.bottom };
    for (const b of list) {
      const inside = b.x >= safe.x - 0.01 && b.y >= safe.y - 0.01 && b.x + b.width <= safe.right + 0.01 && b.y + b.height <= safe.bottom + 0.01;
      table.push({ at, id: b.id, box: boxText(b), inside });
    }
    const small = list.filter((b) => b.width < SMALLEST || b.height < SMALLEST);
    check(`${at}: every button is ${SMALLEST} pixels each way at the least`, small.length === 0, small.map((b) => `${b.id} ${boxText(b)}`).join('; ') || `smallest ${r1(Math.min(...list.map((b) => Math.min(b.width, b.height))))}`);
    const outside = table.filter((t) => t.at === at && !t.inside);
    check(`${at}: every button is inside the safe area`, outside.length === 0, outside.map((t) => `${t.id} ${t.box}`).join('; '));
    const over = [];
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (meet(list[i], list[j])) over.push(`${list[i].id} and ${list[j].id}`);
    check(`${at}: no button is over another`, over.length === 0, over.join('; '));
    const jet = list.find((b) => b.id === 'jet');
    const [jx, jy] = middle(jet);
    const [dx, dy] = middle(list.find((b) => b.id === 'down'));
    const reach = Math.hypot(jx - dx, jy - dy);
    check(`${at}: the down burn's middle is ${REACH[0]} to ${REACH[1]} pixels from the jet's, over it`, reach >= REACH[0] && reach <= REACH[1] && Math.abs(dx - jx) < 1 && dy < jy, `${r1(reach)} pixels, ${r1(jy - dy)} up and ${r1(dx - jx)} across`);
    const [px, py] = middle(list.find((b) => b.id === 'place'));
    const beside = Math.hypot(jx - px, jy - py);
    const [lx, rx] = [list.find((b) => b.id === 'left'), list.find((b) => b.id === 'right')];
    check(`${at}: the placing control's middle is ${BESIDE[0]} to ${BESIDE[1]} pixels from the jet's, level with it and to its left, and clear of the walk and of the down burn`, beside >= BESIDE[0] && beside <= BESIDE[1] && Math.abs(py - jy) < 1 && px < jx && px > rx.x + rx.width + 40, `${r1(beside)} pixels, ${r1(jy - py)} up and ${r1(jx - px)} to the left; the walk's right edge at ${r1(rx.x + rx.width)}, the placing control's left at ${r1(px - 0)}`);

    // The readouts: the band they are kept to on a phone (from the left of the top row to
    // HUD.rowTouch, three rows deep with a split under them), and every pixel they drew.
    const hud = await readouts(page);
    const band = toScreen(hud.frame, hud.k, { x: 5, y: 5, w: HUD.rowTouch - 5, h: 31 });
    const onBand = list.filter((b) => meet(b, band)).map((b) => b.id);
    const onDrawn = list.filter((b) => hud.drawn.some((p) => meet(b, p))).map((b) => b.id);
    check(`${at}: no button is over the readouts' band or any pixel they drew`, onBand.length === 0 && onDrawn.length === 0 && hud.drawn.length > 0, `band ${boxText(band)}${onBand.length ? ' under ' + onBand : ''}; ${hud.drawn.length} pixels drawn${onDrawn.length ? ', under ' + onDrawn : ''}`);
    const xs = hud.drawn.map((p) => p.x);
    const lo = Math.min(...xs);
    const hi = Math.max(...hud.drawn.map((p) => p.x + p.width));
    check(`${at}: the readouts are inside the safe area, and so is the picture`, lo >= safe.x && hi <= safe.right && hud.frame.x >= safe.x - 0.01 && hud.frame.x + hud.frame.width <= safe.right + 0.01, `readouts ${r1(lo)} to ${r1(hi)}, picture ${r1(hud.frame.x)} to ${r1(hud.frame.x + hud.frame.width)}, safe ${safe.x} to ${safe.right}`);

    // How much of the picture the buttons' boxes cover (they do not meet, so their shares add).
    const cover = (b) => Math.max(0, Math.min(b.x + b.width, hud.frame.x + hud.frame.width) - Math.max(b.x, hud.frame.x)) * Math.max(0, Math.min(b.y + b.height, hud.frame.y + hud.frame.height) - Math.max(b.y, hud.frame.y));
    const area = hud.frame.width * hud.frame.height;
    const share = (l) => r1((100 * l.reduce((s, b) => s + cover(b), 0)) / area);
    say(`${at}: the buttons' boxes cover ${share(list)}% of the picture (${share(list.filter((b) => b.id !== 'down' && b.id !== 'place'))}% without the down burn and the placing control, whose own are ${share(list.filter((b) => b.id === 'down'))}% and ${share(list.filter((b) => b.id === 'place'))}%)`);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: SIDES.none });
    await cdp.detach();
  }
  check(`${size.width}x${size.height}: no errors`, tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}
console.log('\n     size and place of every button, CSS pixels, width x height at left,top');
for (const t of table) say(`${t.at.padEnd(22)} ${t.id.padEnd(7)} ${t.box.padEnd(28)} ${t.inside ? 'inside the safe area' : 'OUTSIDE the safe area'}`);

console.log('\n-- NOTED, said once a note is kept (B by a pad or a keyboard on a phone): clear of every button, at both sizes and either notch');
{
  const dir = mkdtempSync(join(tmpdir(), 'sluice-phone-note-'));
  try {
    for (const size of SIZES) {
      const tool = await phone(size, { recordings: dir });
      const { page, read } = tool;
      await read(WANT);
      await frames(page, 4);
      await read(() => {
        window.__noted = null;
        const look = () => {
          const c = document.getElementById('hud');
          const d = c.getContext('2d').getImageData(0, 37, c.width, 12).data;
          let lit = 0;
          for (let i = 3; i < d.length; i += 4) if (d[i] > 0) lit++;
          if (lit > 0 && !window.__noted) window.__noted = true;
          requestAnimationFrame(look);
        };
        look();
      });
      const before = await readouts(page);
      await page.keyboard.press('KeyB');
      await page.waitForFunction(() => window.__noted === true, null, { timeout: 5000 }).catch(() => {});
      const hud = await readouts(page);
      const words = hud.drawn.filter((p) => p.y >= hud.frame.y + 37 * hud.k);
      check(`${size.width}x${size.height}: a note kept shows NOTED under the readouts' band, where nothing was drawn before`, words.length > 0 && before.drawn.filter((p) => p.y >= before.frame.y + 37 * before.k).length === 0, `${words.length} pixels drawn under row 37`);
      for (const [side, inset] of Object.entries(SIDES)) {
        const cdp = await insets(page, inset);
        await frames(page, 3);
        const list = await buttons(page);
        const under = list.filter((b) => words.some((p) => meet(b, p))).map((b) => b.id);
        const lo = Math.min(...words.map((p) => p.x));
        check(`${size.width}x${size.height}, notch ${side}: no button is over the words`, under.length === 0 && words.length > 0, `words at ${r1(lo)} across, ${r1(Math.min(...words.map((p) => p.y)))} down${under.length ? '; under ' + under : ''}`);
        await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: SIDES.none });
        await cdp.detach();
      }
      check(`${size.width}x${size.height}: the buttons are what they were with a note said`, (await buttons(page)).map((b) => b.id).sort().join() === 'down,jet,left,pause,place,right');
      check(`${size.width}x${size.height}: no errors with a note`, tool.errors.length === 0, tool.errors.join(' | '));
      await tool.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

console.log("\n-- the hint's plate (plans/hints.md, part 2b), once a room has kept the player 90 s: one target of a thumb's size, inside the safe area, over no button; and the places the marker keeps out of cover every button");
for (const size of SIZES) {
  const tool = await phone(size, { level: 'one', speed: 4 });
  const { page, read } = tool;
  await read(WANT);
  const on = await tool.waitFor(() => sluice.hint?.offered, 130);
  await frames(page, 4);
  check(`${size.width}x${size.height}: a room kept the player 90 s and the plate is drawn`, on && (await read(() => sluice.hint.shown.plate)), `${await read(() => sluice.hint.seconds)} s`);
  for (const [side, inset] of Object.entries(SIDES)) {
    const cdp = await insets(page, inset);
    await frames(page, 3);
    const at = `${size.width}x${size.height}, notch ${side}`;
    safeNow = { x: inset.left, y: inset.top, right: size.width - inset.right, bottom: size.height - inset.bottom };
    const list = await thumbs(at, 'the plate in play', tool, 1);
    const hint = list.filter((b) => b.on?.hint === true);
    const buttons_ = await buttons(page);
    const under = buttons_.filter((b) => hint.some((h) => over(b, h))).map((b) => b.id);
    check(`${at}: the plate is the one target, says HINT for a thumb, and is over no steering or pause button`, hint.length === 1 && list.length === 1 && under.length === 0, `${hint.length} of ${list.length} targets${under.length ? ', over ' + under : ''}; buttons ${buttons_.map((b) => b.id).join(' ')}`);
    // Each button's box, in the readouts' own pixels, lies inside one of the boxes the marker is kept out of (HUD.hintKeepOut).
    const { frame, k } = await frameOf(page);
    const loose = buttons_
      .map((b) => ({ id: b.id, x: (b.x - frame.x) / k, y: (b.y - frame.y) / k, w: b.width / k, h: b.height / k }))
      // Only what is over the picture: on a screen wider than the picture a button may stand in the bar beside it, where no marker is.
      .map((b) => ({ id: b.id, x: Math.max(0, b.x), y: Math.max(0, b.y), w: Math.min(480, b.x + b.w) - Math.max(0, b.x), h: Math.min(270, b.y + b.h) - Math.max(0, b.y) }))
      .filter((b) => b.w > 0 && b.h > 0)
      .filter((b) => !HUD.hintKeepOut.some((r) => b.x >= r.x - 0.5 && b.y >= r.y - 0.5 && b.x + b.w <= r.x + r.w + 0.5 && b.y + b.h <= r.y + r.h + 0.5));
    check(`${at}: every on-screen button is inside a box the hint's marker is kept out of`, loose.length === 0, loose.map((b) => `${b.id} ${r1(b.x)},${r1(b.y)} ${r1(b.w)}x${r1(b.h)}`).join('; ') || `${HUD.hintKeepOut.length} boxes`);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: SIDES.none });
    await cdp.detach();
  }
  safeNow = null;
  await frames(page, 3);
  const plate = await targetBox(tool, (t) => t.on?.hint === true);
  await tapAt(page, { x: plate.x, y: plate.y, width: plate.width, height: plate.height });
  await frames(page, 3);
  await frames(page, 3);
  check(`${size.width}x${size.height}: a tap on the plate asks for the hint, and for a thumb the plate stays`, (await read(() => sluice.hint.asked)) && (await read(() => sluice.hint.shown.plate)), '');
  // Asked, with the card up, the plate is still the one target: 48 CSS pixels, inside the safe area, over no button, and clear of the card.
  for (const [side, inset] of Object.entries(SIDES)) {
    const cdp = await insets(page, inset);
    await frames(page, 3);
    safeNow = { x: inset.left, y: inset.top, right: size.width - inset.right, bottom: size.height - inset.bottom };
    const list = await thumbs(`${size.width}x${size.height}, notch ${side}`, 'the plate, asked, the card up', tool, 1);
    const bs = await buttons(page);
    const hit = list.filter((h) => h.on?.hint === true && bs.some((b) => over(b, h)));
    check(`${size.width}x${size.height}, notch ${side}: asked, the plate is the one target and over no button`, list.length === 1 && list[0].on?.hint === true && hit.length === 0, `${list.length} targets`);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: SIDES.none });
    await cdp.detach();
  }
  safeNow = null;
  check(`${size.width}x${size.height}: no errors with the hint`, tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}

console.log('\n-- a fault, said on a phone: RELOAD is a button of 48 pixels or more, inside the safe area, at both sizes and either notch, and the steering is put away');
{
  const BREAK = () => {
    const broke = () => {
      throw new Error('the camera broke');
    };
    sluice.camera.follow = broke;
    sluice.fx.drawBack = broke;
  };
  const reloadBox = (page) =>
    page.evaluate(() => {
      const b = document.querySelector('#msg button');
      if (!b) return null;
      const r = b.getBoundingClientRect();
      const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return { x: r.x, y: r.y, width: r.width, height: r.height, on: top === b, touch: getComputedStyle(document.getElementById('touch')).display, shown: !document.getElementById('msg').hidden };
    });
  for (const size of SIZES) {
    const tool = await phone(size);
    const { page, read } = tool;
    await tool.waitGame(0.3);
    await read(BREAK);
    await page.waitForFunction(() => !document.getElementById('msg').hidden, null, { timeout: 5000 }).catch(() => {});
    for (const [side, inset] of Object.entries(SIDES)) {
      const cdp = await insets(page, inset);
      await frames(page, 2);
      const at = `${size.width}x${size.height}, notch ${side}`;
      const b = await reloadBox(page);
      const safe = { x: inset.left, y: inset.top, right: size.width - inset.right, bottom: size.height - inset.bottom };
      check(`${at}: a fault shows RELOAD, ${SMALLEST} pixels each way at the least, with nothing over it`, !!b && b.shown && b.width >= SMALLEST && b.height >= SMALLEST && b.on, b ? boxText(b) : 'no button');
      check(`${at}: and RELOAD is inside the safe area`, !!b && b.x >= safe.x - 0.01 && b.y >= safe.y - 0.01 && b.x + b.width <= safe.right + 0.01 && b.y + b.height <= safe.bottom + 0.01, b ? `${boxText(b)}; safe ${safe.x} to ${safe.right}, ${safe.y} to ${safe.bottom}` : 'no button');
      check(`${at}: and the steering and pause buttons are put away`, !!b && b.touch === 'none');
      await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: SIDES.none });
      await cdp.detach();
    }
    const b = await reloadBox(page);
    await Promise.all([page.waitForEvent('load', { timeout: 8000 }).catch(() => null), page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2)]);
    await page.waitForFunction(() => window.sluice, null, { timeout: 20000 }).catch(() => {});
    const again = await read(() => ({ fault: sluice.fault.stopped, hidden: document.getElementById('msg').hidden, touch: getComputedStyle(document.getElementById('touch')).display }));
    check(`${size.width}x${size.height}: a thumb on RELOAD begins the page afresh, the steering back`, again.fault === null && again.hidden && again.touch === 'block', JSON.stringify(again));
    check(`${size.width}x${size.height}: no errors but the ones made`, tool.errors.every((e) => /the camera broke/.test(e)), tool.errors.join(' | '));
    await tool.close();
  }
  // Held upright, the card is over the message, as it is over everything, and the message is there under it for when the phone is turned.
  {
    const tool = await phone({ width: 844, height: 390 });
    const { page, read } = tool;
    await tool.waitGame(0.3);
    await read(BREAK);
    await page.waitForFunction(() => !document.getElementById('msg').hidden, null, { timeout: 5000 }).catch(() => {});
    await page.setViewportSize({ width: 390, height: 844 });
    await frames(page, 3);
    const up = await read(() => ({ card: getComputedStyle(document.getElementById('rotate')).display, msg: !document.getElementById('msg').hidden, fault: document.body.dataset.fault ?? null }));
    check('held upright, the card stands over a fault, and the fault stands under it', up.card === 'grid' && up.msg && up.fault === 'error', JSON.stringify(up));
    await page.setViewportSize({ width: 844, height: 390 });
    await frames(page, 3);
    const back = await reloadBox(page);
    check('turned back, the message and its button are there to be touched', !!back && back.shown && back.on && back.height >= SMALLEST, back ? boxText(back) : 'no button');
    await tool.close();
  }
  // A page that never started, with the title's picture over the whole phone (fixed, above the frame): the message is over it.
  for (const size of SIZES) {
    const tool = await phone(size, { loading: true });
    const { page } = tool;
    await page.route('**/src/shell.js', (r) => r.abort());
    await page.goto(tool.origin + '?dry&hold=5');
    await page.waitForFunction(() => !document.getElementById('msg').hidden, null, { timeout: 15000 }).catch(() => {});
    await frames(page, 2);
    const b = await reloadBox(page);
    check(`${size.width}x${size.height}: a page that never started shows its message and RELOAD over the title's picture, ${SMALLEST} pixels each way at the least`, !!b && b.on && b.width >= SMALLEST && b.height >= SMALLEST && b.shown, b ? boxText(b) : 'no button');
    await tool.close();
  }
  // A phone with neither liquid (plans/webgl.md part 8): WebGPU and WebGL2 taken away before the page runs, the title's picture asked for. The
  // message, the longest the page says of itself, is read whole: every line of it inside the screen and the safe area, the picture gone, and
  // nothing over it.
  const NEITHER = () => {
    Object.defineProperty(navigator, 'gpu', { value: undefined, configurable: true });
    const made = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...more) {
      return kind === 'webgl2' ? null : made.call(this, kind, ...more);
    };
  };
  for (const size of SIZES) {
    for (const [side, inset] of Object.entries(SIDES)) {
      const tool = await phone(size, { loading: true });
      const { page } = tool;
      await insets(page, inset);
      await page.addInitScript(NEITHER);
      await page.goto(tool.origin + '?quality=2&hold=5');
      await page.waitForFunction(() => !document.getElementById('msg').hidden, null, { timeout: 15000 }).catch(() => {});
      await frames(page, 2);
      const m = await page.evaluate(() => {
        const msg = document.getElementById('msg');
        const range = document.createRange();
        range.selectNodeContents(msg);
        const lines = [...range.getClientRects()].map((r) => ({ x: r.x, y: r.y, width: r.width, height: r.height }));
        const over = lines.every((r) => document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === msg);
        return { text: msg.textContent, shown: !msg.hidden, lines, over, picture: !!document.getElementById('loading'), w: innerWidth, h: innerHeight };
      });
      const inside = m.lines.length > 0 && m.lines.every((r) => r.x >= inset.left && r.y >= inset.top && r.x + r.width <= m.w - inset.right && r.y + r.height <= m.h - inset.bottom);
      check(
        `${size.width}x${size.height}, notch ${side}: with neither WebGPU nor WebGL2 the message is read whole, every line inside the safe area and over everything, the picture gone`,
        m.shown && /WebGPU or WebGL2/.test(m.text) && inside && m.over && !m.picture,
        `${m.lines.length} lines, ${m.lines.map((r) => `${r.x.toFixed(0)}..${(r.x + r.width).toFixed(0)} at ${r.y.toFixed(0)}`).join(', ')}; over ${m.over}; picture ${m.picture}`,
      );
      await tool.close();
    }
  }
}

// The tuning panel on a phone (`?panel`, the user's, 2026-12-04: "The panel hides the game controls so I can't play it"). It opens folded to its
// readout, which says what the liquid runs on, and neither folded nor open does it lie over any button of the thumbs' (every control wanted) or pause;
// its fold button is a thumb's size and a tap on it opens and folds it.
console.log('\n-- the tuning panel on a phone: opened folded, over no button, folded and opened by a thumb');
for (const size of SIZES) {
  for (const [side, inset] of Object.entries(SIDES)) {
    const tool = await phone(size, { query: 'panel' });
    const { page, read } = tool;
    await insets(page, inset);
    await read(WANT);
    await page.waitForSelector('#sluice-panel', { timeout: 15000 });
    await frames(page, 4);
    const panel = () =>
      page.evaluate(() => {
        const box = (el) => {
          const r = el.getBoundingClientRect();
          return { x: r.x, y: r.y, width: r.width, height: r.height };
        };
        const root = document.getElementById('sluice-panel');
        const fold = root.querySelector('[data-act=fold]');
        return { folded: root.classList.contains('folded'), box: box(root), fold: box(fold), says: root.querySelector('.sp-figs').textContent, w: innerWidth, h: innerHeight };
      });
    const where = `${size.width}x${size.height}, notch ${side}`;
    const list = await buttons(page);
    const clear = (p) => {
      const under = list.filter((b) => meet(b, p.box)).map((b) => b.id);
      const inside = p.box.x >= inset.left && p.box.y >= inset.top && p.box.x + p.box.width <= p.w - inset.right && p.box.y + p.box.height <= p.h - inset.bottom;
      return { ok: under.length === 0 && inside, said: `panel ${boxText(p.box)}${under.length ? ', over ' + under.join(' ') : ''}${inside ? '' : ', outside the safe area'}` };
    };
    const shut = await panel();
    const a = clear(shut);
    check(`${where}: the panel opens folded, over no button (${list.map((b) => b.id).join(' ')}), and its readout says the liquid`, shut.folded && a.ok && /liquid/.test(shut.says), a.said);
    check(`${where}: its fold button is ${SMALLEST} pixels each way at the least`, shut.fold.width >= SMALLEST && shut.fold.height >= SMALLEST, boxText(shut.fold));
    await tapAt(page, shut.fold);
    await frames(page, 2);
    const opened = await panel();
    const b = clear(opened);
    check(`${where}: a tap opens it, and open it is over no button either, and taller than its readout`, !opened.folded && b.ok && opened.box.height > shut.box.height + 40, b.said);
    await tapAt(page, opened.fold);
    await frames(page, 2);
    const again = await panel();
    check(`${where}: and a second tap folds it again, and the game is still playing`, again.folded && (await read(() => sluice.shell.state)) === 'playing', `${again.folded}`);
    await tool.close();
  }
}

console.log('\n-- no button over the player where they stand at the start of each level');
for (const size of SIZES) {
  for (const level of EVERY) {
    for (const [side, inset] of Object.entries(SIDES)) {
      const tool = await phone(size, { level: level.id });
      const { page, read } = tool;
      await insets(page, inset);
      await read(WANT);
      await frames(page, 4);
      const list = await buttons(page);
      const hud = await readouts(page);
      const p = await read(() => ({ ...sluice.game.player, view: sluice.camera.view() }));
      const body = toScreen(hud.frame, hud.k, { x: p.x - p.view.x, y: p.y - p.view.y, w: T.playerW, h: T.playerH });
      const under = list.filter((b) => meet(b, body)).map((b) => b.id);
      check(`${size.width}x${size.height}, notch ${side}, level ${level.id}: no button over the player at the start`, under.length === 0, `player ${boxText(body)}${under.length ? ', under ' + under : ''}`);
      await tool.close();
    }
  }
}

console.log('\n-- five touches at once');
for (const size of SIZES) {
  const tool = await phone(size);
  const { page, read } = tool;
  await read(WANT);
  await frames(page, 4);
  const list = await buttons(page);
  const at = Object.fromEntries(STEER.map((id, n) => {
    const [x, y] = middle(list.find((b) => b.id === id));
    return [id, { x, y, id: n + 1 }];
  }));
  const cdp = await page.context().newCDPSession(page);
  const held = () => read(() => sluice.held);
  const holding = [];
  const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  const seen = [];
  for (const id of ['left', 'jet', 'right', 'down', 'place']) {
    holding.push(at[id]);
    await touch('touchStart', holding);
    await frames(page);
    const h = await held();
    seen.push(`${id} down: ${STEER.filter((k) => h[k]).join('+')}`);
  }
  const all = await held();
  const five = STEER.every((k) => all[k]);
  // Each let go on its own, the others still held. Chromium takes a touch's start as every point
  // now down, and its end as the points lifted.
  const order = ['jet', 'place', 'down', 'left', 'right'];
  let alone = true;
  for (const id of order) {
    holding.splice(holding.indexOf(at[id]), 1);
    await touch('touchEnd', [at[id]]);
    await frames(page);
    const h = await held();
    const want = Object.fromEntries(STEER.map((k) => [k, holding.some((p) => p === at[k])]));
    const same = STEER.every((k) => !!h[k] === want[k]);
    alone &&= same;
    seen.push(`${id} up: ${STEER.filter((k) => h[k]).join('+') || 'nothing'}`);
  }
  check(`${size.width}x${size.height}: left, right, jet, down and place held at once by five touches`, five, seen.slice(0, 5).join('; '));
  check(`${size.width}x${size.height}: each let go on its own, the rest still held`, alone, seen.slice(5).join('; '));
  check(`${size.width}x${size.height}: no errors`, tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}

console.log('\n-- the down burn shown only while it is wanted');
for (const size of SIZES) {
  // Level two's start room: its floor is rock but for a pane of thin ice let into it. Standing on
  // the rock the button is not there; standing on the ice it is, and a thumb on it burns; stepped
  // back onto the rock it goes, and lets go of what it held.
  const tool = await phone(size, { level: 'two' });
  const { page, read } = tool;
  await frames(page, 4);
  const has = async () => (await buttons(page)).some((b) => b.id === 'down');
  const put = async (x) => {
    await read((x) => sluice.teleport(x, 22 * 8 - 14), x);
    await tool.waitGame(0.3);
    await frames(page, 2);
  };
  await put(8 * 8);
  const onRock = await has();
  await put(20 * 8 - 5);
  const onIce = await has();
  const box = (await buttons(page)).find((b) => b.id === 'down');
  let burnt = false;
  if (box) {
    const cdp = await page.context().newCDPSession(page);
    const [x, y] = middle(box);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
    await frames(page, 3);
    burnt = (await read(() => sluice.held.down && sluice.game.player.burning)) === true;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x, y, id: 1 }] });
    await frames(page, 2);
    await cdp.detach();
  }
  if (shots) await tool.shot(`${shots}/play-down-${size.width}x${size.height}.png`);
  await put(8 * 8);
  const back = await has();
  check(`${size.width}x${size.height}: the down burn's button is not there on rock, is there on ice, burns under a thumb, and goes again on rock`, !onRock && onIce && burnt && !back && (await read(() => sluice.held.down)) === false, `on rock ${onRock}, on the ice ${onIce}, burning under a thumb ${burnt}, back on rock ${back}`);
  check(`${size.width}x${size.height}: no errors`, tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}

console.log('\n-- the placing control shown only while it is wanted');
for (const size of SIZES) {
  // Level one has no block, so the game never wants it: no button. Wanted, it is there, and a thumb on it holds the
  // control; once it is not wanted again the button goes, and lets go of what it held.
  const tool = await phone(size);
  const { page, read } = tool;
  await frames(page, 4);
  const has = async () => (await buttons(page)).some((b) => b.id === 'place');
  const never = await has();
  await read(WANT);
  await frames(page, 3);
  const wanted = await has();
  const box = (await buttons(page)).find((b) => b.id === 'place');
  let held = false;
  const cdp = await page.context().newCDPSession(page);
  if (box) {
    const [x, y] = middle(box);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
    await frames(page, 3);
    held = (await read(() => sluice.held.place)) === true;
  }
  await read(() => {
    for (const name of ['down', 'place']) {
      delete sluice.game.wants[name];
      sluice.game.wants[name] = false;
    }
  });
  await frames(page, 3);
  const gone = !(await has());
  const letGo = (await read(() => sluice.held.place)) === false;
  await cdp.detach();
  check(`${size.width}x${size.height}: the placing control's button is not there with no block to set, is there once wanted, holds the control under a thumb, and goes, letting go, when it is not wanted`, !never && wanted && held && gone && letGo, `before ${never}, wanted ${wanted}, held ${held}, then gone ${gone}, let go ${letGo}`);
  check(`${size.width}x${size.height}: no errors`, tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}

console.log('\n-- every screen by thumb, at both sizes, with a notch on either side or none');
for (const size of SIZES) {
  for (const [side, inset] of Object.entries(SIDES)) {
    const where = `${size.width}x${size.height}${side === 'none' ? '' : `, notch ${side}`}`;
    // The whole walk at every size and side, the settings and the cleared screen's NEXT once a size.
    const whole = side === 'none';
    const tool = await phone(size, { title: true });
    const { page, read } = tool;
    await insets(page, inset);
    await page.waitForTimeout(600);
    safeNow = { x: inset.left, y: inset.top, right: size.width - inset.right, bottom: size.height - inset.bottom };
    const state = () => read(() => ({ shell: sluice.shell.state, level: sluice.level.id, time: sluice.game.time, chosen: sluice.title.chosen }));
    const tapOn = async (test, what) => {
      const box = await targetBox(tool, test);
      if (!box) return check(`${where}: there is ${what} to tap`, false);
      await tapAt(page, box);
      await frames(page);
    };
    // Taps on places where nothing is drawn to be touched, in the readouts' pixels: the given ones.
    const nothing = async (places) => {
      const { frame, k } = await frameOf(page);
      for (const [x, y] of places) await page.touchscreen.tap(frame.x + x * k, frame.y + y * k);
      await frames(page);
    };
    // The title: a button for each level a page holds, and the way into the settings.
    const listed = Math.min(LEVELS.length, PER_PAGE);
    await thumbs(where, 'the title', tool, listed + 3);
    if (shots && whole) await tool.shot(`${shots}/title-${where}.png`);
    await nothing([[240, 50], [240, 262], [30, 200], [460, 200]]);
    let s = await state();
    check(`${where}: on the title, a tap on nothing does nothing`, s.shell === 'title' && s.chosen === 0, JSON.stringify(s));
    // The bonus levels: a button at the top right, level with the settings entry at the top left, and a tap on it shows them and then the main run again.
    const place = await frameOf(page);
    const bonus = await targetBox(tool, (t) => t.on?.section === true);
    const gear = await targetBox(tool, (t) => t.on?.settings === 'open');
    check(`${where}: the bonus button is ${SMALLEST} pixels each way at the least, at the top right of the picture and level with the settings entry`, !!bonus && bonus.width >= SMALLEST && bonus.height >= SMALLEST && bonus.x + bonus.width / 2 > place.frame.x + place.frame.width * 0.8 && Math.abs(bonus.y - gear.y) < 1 && Math.abs(bonus.height - gear.height) < 1, bonus ? boxText(bonus) : 'none');
    const showing = () => read(() => ({ section: sluice.section, level: sluice.level.id, shell: sluice.shell.state }));
    await tapOn((t) => t.on?.section === true, 'the bonus button');
    let sec = await showing();
    check(`${where}: a tap on it shows the bonus levels, their first level behind the title, and starts nothing`, sec.section === 'bonus' && sec.shell === 'title' && sec.level !== 'one', JSON.stringify(sec));
    await thumbs(where, 'the bonus levels', tool, 3);
    if (shots && whole) await tool.shot(`${shots}/title-bonus-${where}.png`);
    await tapOn((t) => t.on?.section === true, 'the levels button');
    sec = await showing();
    check(`${where}: a tap on it again shows the main run, level one behind the title`, sec.section === 'main' && sec.shell === 'title' && sec.level === 'one', JSON.stringify(sec));
    // The help, from the title: its plate beside the settings', its three targets, every page turned by thumb and left by BACK.
    {
      const help = () => read(() => ({ ...sluice.help, shell: sluice.shell.state, level: sluice.level.id, time: sluice.game.time }));
      const plate = await targetBox(tool, (t) => t.on?.help === 'open');
      const entry = await targetBox(tool, (t) => t.on?.settings === 'open');
      const gap = plate && entry ? plate.x - (entry.x + entry.width) : NaN;
      say(`${where}: the HELP target ${plate ? boxText(plate) : 'none'}, the SETTINGS target ${entry ? boxText(entry) : 'none'}, ${r1(gap)} CSS pixels between them`);
      check(`${where}: the HELP plate's target is ${SMALLEST} pixels each way at the least, level with the settings entry's, and does not lie over it`, !!plate && !!entry && plate.width >= SMALLEST && plate.height >= SMALLEST && Math.abs(plate.y - entry.y) < 1 && Math.abs(plate.height - entry.height) < 1 && gap >= -0.01, plate ? `gap ${r1(gap)}` : 'none');
      await tapOn((t) => t.on?.help === 'open', 'the HELP plate');
      let h = await help();
      check(`${where}: a tap on the plate opens the help at its first page, over the title, which is not started`, h.open && h.page === 0 && h.from === 'title' && h.shell === 'title' && h.level === 'one' && h.time === 0, JSON.stringify(h));
      const first = await thumbs(where, 'the help, its first page', tool, 3);
      check(`${where}: the help draws three targets, the arrow back, the arrow on and BACK, and no more`, first.map((b) => nameOf(b.on)).join(' ') === '{"help":"backward"} {"help":"on"} {"help":"back"}', first.map((b) => nameOf(b.on)).join(' '));
      if (shots && whole) await tool.shot(`${shots}/help-first-${where}.png`);
      await tapOn((t) => t.on?.help === 'backward', 'the arrow back');
      check(`${where}: a tap on the arrow back at the first page does nothing`, (await help()).page === 0);
      let at = 0;
      for (let n = 1; n < PAGES; n++) {
        await tapOn((t) => t.on?.help === 'on', 'the arrow on');
        at += (await help()).page === n ? 1 : 0;
      }
      await tapOn((t) => t.on?.help === 'on', 'the arrow on');
      h = await help();
      check(`${where}: a tap on the arrow on turns every page to the last, and holds there`, at === PAGES - 1 && h.page === PAGES - 1 && h.open, `${at} turns, at ${h.page} of ${h.pages}`);
      await thumbs(where, 'the help, its last page', tool, 3);
      if (shots && whole) await tool.shot(`${shots}/help-last-${where}.png`);
      at = 0;
      for (let n = PAGES - 2; n >= 0; n--) {
        await tapOn((t) => t.on?.help === 'backward', 'the arrow back');
        at += (await help()).page === n ? 1 : 0;
      }
      check(`${where}: a tap on the arrow back turns every page back to the first`, at === PAGES - 1 && (await help()).page === 0, `${at} turns`);
      await nothing([[20, 135], [460, 135], [240, 266]]);
      check(`${where}: a tap beside the panel does nothing`, (await help()).open && (await state()).shell === 'title');
      await tapOn((t) => t.on?.help === 'back', 'BACK');
      h = await help();
      check(`${where}: a tap on BACK leaves it for the title, not started`, !h.open && h.shell === 'title' && h.level === 'one' && h.time === 0, JSON.stringify(h));
    }
    if (whole) {
      // The settings screen from the title, every choice, put back and back.
      await tapOn((t) => t.on?.settings === 'open', 'a way into the settings');
      check(`${where}: a tap on the title's entry opens the settings`, (await read(() => sluice.settings.open)) === true);
      await thumbs(where, 'the settings screen', tool, 11);
      if (shots) await tool.shot(`${shots}/settings-${where}.png`);
      await tapOn((t) => t.on?.settings === 'back', 'a way back');
      check(`${where}: a tap on back leaves it for the title`, (await read(() => sluice.settings.open)) === false && (await state()).shell === 'title');
      // A key pressed (a keyboard on the phone): the settings show the controls line, and its list.
      await page.keyboard.press('KeyO');
      await frames(page);
      await thumbs(where, 'the settings, a key pressed', tool, 12);
      await tapOn((t) => t.on?.settings === 'controls', 'a controls line');
      check(`${where}: with a key pressed, a tap on the controls line opens the list of controls`, !!(await read(() => sluice.settings.controls)));
      await thumbs(where, 'the list of controls', tool, 13);
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');
      await frames(page);
      check(`${where}: Escape twice leaves the list and the settings`, (await read(() => sluice.settings.open)) === false && (await state()).shell === 'title');
    }
    if (LEVELS.length > 1) {
      // A shut level: chosen, the title stays, and the line at the foot says what opens it.
      const foot = () => read(async () => {
        const { C } = await import('/src/palette.js');
        // The line is white, and yellow for a moment after a start was asked of the shut level.
        const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).join();
        const want = [hex(C.white), hex(C.yellow)];
        const d = document.getElementById('hud').getContext('2d').getImageData(40, 244, 400, 14).data;
        let n = 0;
        for (let i = 0; i < d.length; i += 4) n += want.includes(`${d[i]},${d[i + 1]},${d[i + 2]}`) && d[i + 3] === 255 ? 1 : 0;
        return n;
      });
      const before = await foot();
      await tapOn((t) => t.on?.level === 1, "level two's button");
      s = await state();
      const said = await read(() => sluice.title.targets.length);
      const after = await foot();
      check(`${where}: on the title, a tap on a shut level chooses it, starts nothing, and says what opens it`, s.shell === 'title' && s.chosen === 1 && before < 10 && after > before + 30, `${JSON.stringify(s)}; ${before} then ${after} lit pixels on the line at the foot; ${said} targets`);
      if (shots && whole) await tool.shot(`${shots}/title-shut-${where}.png`);
    }
    await tapOn((t) => t.on?.level === 0, "level one's button");
    s = await state();
    check(`${where}: a tap on level one's button chooses it and starts it`, s.shell === 'playing' && s.level === LEVELS[0].id && s.chosen === 0, JSON.stringify(s));
    await page.waitForTimeout(350);
    const inPlay = (await buttons(page)).map((b) => b.id).sort().join(',');
    check(`${where}: in play only the steering and pause are on the screen`, inPlay === 'jet,left,pause,right', inPlay);
    await tool.waitGame(1.5);
    const button = async (id) => (await buttons(page)).find((b) => b.id === id);
    if (whole) {
      await read(WANT);
      await frames(page, 3);
      if (shots) await tool.shot(`${shots}/play-down-${where}.png`);
      await read(() => {
        delete sluice.game.wants.down;
      });
    }
    await tapAt(page, await button('pause'));
    await frames(page);
    s = await state();
    check(`${where}: the pause button pauses`, s.shell === 'paused', JSON.stringify(s));
    // The steering fades out over a quarter of a second.
    await page.waitForTimeout(350);
    if (shots && whole) await tool.shot(`${shots}/pause-${where}.png`);
    const shown = (await buttons(page)).map((b) => b.id).sort().join(',');
    check(`${where}: paused, none of the page's own buttons is there, the steering and pause gone`, shown === '', shown);
    await thumbs(where, 'the pause', tool, 5);
    await nothing([[240, 40], [40, 135], [440, 135], [240, 262]]);
    s = await state();
    check(`${where}: paused, a tap on nothing does nothing`, s.shell === 'paused', JSON.stringify(s));
    if (whole) {
      await tapOn((t) => t.on?.settings === 'open', 'SETTINGS');
      await thumbs(where, 'the settings from the pause', tool, 11);
      await tapOn((t) => t.on?.settings === 'back', 'a way back');
      check(`${where}: the settings opened from the pause go back to it`, (await read(() => sluice.settings.open)) === false && (await state()).shell === 'paused');
    }
    {
      // The help from the pause: the plate under the readouts' band, the game's clock where it was, BACK going back to the pause.
      const stood = (await state()).time;
      await tapOn((t) => t.on?.help === 'open', 'the HELP plate on the pause');
      await thumbs(where, 'the help from the pause', tool, 3);
      let h = await read(() => ({ ...sluice.help, shell: sluice.shell.state }));
      check(`${where}: a tap on the pause's HELP plate opens the help over it, which stays paused`, h.open && h.from === 'paused' && h.shell === 'paused', JSON.stringify(h));
      await tapOn((t) => t.on?.help === 'on', 'the arrow on');
      await tapOn((t) => t.on?.help === 'back', 'BACK');
      h = await read(() => ({ ...sluice.help, shell: sluice.shell.state, time: sluice.game.time }));
      check(`${where}: BACK goes back to the pause, which is not resumed, the game's clock where it was`, !h.open && h.shell === 'paused' && h.time === stood, `${JSON.stringify(h)} from ${stood}`);
    }
    await tapOn((t) => t.on === 'resume', 'RESUME');
    s = await state();
    check(`${where}: paused, a tap on RESUME goes on`, s.shell === 'playing', JSON.stringify(s));
    await tool.waitGame(0.5);
    await tapAt(page, await button('pause'));
    await frames(page);
    const before = (await state()).time;
    await tapOn((t) => t.on === 'restart', 'RESTART');
    s = await state();
    check(`${where}: paused, a tap on RESTART starts the level again`, s.shell === 'playing' && s.time < before && s.time < 0.5, `${before.toFixed(2)} then ${s.time.toFixed(2)}`);
    await tool.waitGame(0.5);
    await tapAt(page, await button('pause'));
    await frames(page);
    await tapOn((t) => t.on === 'menu', 'MENU');
    s = await state();
    check(`${where}: paused, a tap on MENU goes to the title, level one left chosen and reset`, s.shell === 'title' && s.chosen === 0 && s.level === LEVELS[0].id && s.time === 0, JSON.stringify(s));
    await tapOn((t) => t.on?.level === 0, "level one's button");

    // Cleared: stepped into the exit. A tap on nothing does nothing, AGAIN goes again, MENU goes to
    // the title; cleared once more, NEXT plays the next level.
    const clear = async () => {
      await tool.waitGame(0.3);
      const exit = await read(() => sluice.game.parts.find((p) => p.kind === 'exit'));
      await tool.teleport(exit.x + 4, exit.y + exit.h - T.playerH);
      await tool.waitFor(() => sluice.shell.state === 'cleared', 3);
      await page.waitForTimeout(1800);
      await frames(page);
    };
    await clear();
    s = await state();
    check(`${where}: the cleared screen comes up at the exit`, s.shell === 'cleared', JSON.stringify(s));
    await thumbs(where, 'the cleared screen', tool, LEVELS.length > 1 ? 3 : 2);
    if (shots && whole) await tool.shot(`${shots}/cleared-${where}.png`);
    await nothing([[240, 30], [40, 135], [440, 135], [240, 250]]);
    s = await state();
    check(`${where}: cleared, a tap on nothing does nothing`, s.shell === 'cleared' && s.level === LEVELS[0].id, JSON.stringify(s));
    await tapOn((t) => t.on === 'again', 'AGAIN');
    s = await state();
    check(`${where}: cleared, a tap on AGAIN plays the level again`, s.shell === 'playing' && s.level === LEVELS[0].id && s.time < 0.5, JSON.stringify(s));
    await clear();
    await tapOn((t) => t.on === 'menu', 'MENU');
    s = await state();
    check(`${where}: cleared, a tap on MENU goes to the title, the level left chosen and reset`, s.shell === 'title' && s.chosen === 0 && s.level === LEVELS[0].id && s.time === 0, JSON.stringify(s));
    if (LEVELS.length > 1 && whole) {
      await tapOn((t) => t.on?.level === 0, "level one's button");
      await clear();
      await tapOn((t) => t.on === 'next', 'NEXT');
      s = await state();
      check(`${where}: cleared, a tap on NEXT plays the next level`, s.shell === 'playing' && s.level === LEVELS[1].id && s.chosen === 1, JSON.stringify(s));
      // The record now has level one cleared: after a reload the second level is open and a tap starts it.
      await page.reload();
      await page.waitForFunction(() => window.sluice, null, { timeout: 60000 });
      await page.waitForTimeout(600);
      await tapOn((t) => t.on?.level === 1, "level two's button");
      s = await state();
      check(`${where}: once open, a tap on the second level's button on the title chooses it and starts it`, s.shell === 'playing' && s.level === LEVELS[1].id && s.chosen === 1, JSON.stringify(s));
    }
    check(`${where}: no errors`, tool.errors.length === 0, tool.errors.join(' | '));
    await tool.close();
  }
}
safeNow = null;

console.log("\n-- the last screen (Sluice cleared, the whole game's) by thumb, at both sizes, with a notch on either side or none");
for (const size of SIZES) {
  for (const [side, inset] of Object.entries(SIDES)) {
    const where = `${size.width}x${size.height}${side === 'none' ? '' : `, notch ${side}`}`;
    const tool = await phone(size, { level: 'seventeen' });
    const { page, read } = tool;
    await insets(page, inset);
    await page.waitForTimeout(600);
    safeNow = { x: inset.left, y: inset.top, right: size.width - inset.right, bottom: size.height - inset.bottom };
    const state = () => read(() => ({ shell: sluice.shell.state, level: sluice.level.id, time: sluice.game.time, last: !!sluice.run?.last }));
    const tapOn = async (test, what) => {
      const box = await targetBox(tool, test);
      if (!box) return check(`${where}: there is ${what} to tap`, false);
      await tapAt(page, box);
      await frames(page);
    };
    const clear = async () => {
      await tool.waitGame(0.3);
      const exit = await read(() => sluice.game.parts.find((p) => p.kind === 'exit'));
      await tool.teleport(exit.x + 4, exit.y + exit.h - T.playerH);
      await tool.waitFor(() => sluice.shell.state === 'cleared', 3);
      await page.waitForTimeout(1800);
      await frames(page);
    };
    await clear();
    let s = await state();
    check(`${where}: Sluice cleared comes up on the last screen`, s.shell === 'cleared' && s.level === 'seventeen' && s.last === true, JSON.stringify(s));
    const list = await thumbs(where, 'the last screen', tool, 2);
    check(`${where}: the last screen's two buttons are AGAIN and MENU`, list.map((b) => nameOf(b.on)).join(' ') === 'again menu', list.map((b) => nameOf(b.on)).join(' '));
    if (shots && side === 'none') await tool.shot(`${shots}/last-${where}.png`);
    const { frame, k } = await frameOf(page);
    for (const [x, y] of [[240, 10], [20, 135], [460, 135], [240, 262]]) await page.touchscreen.tap(frame.x + x * k, frame.y + y * k);
    await frames(page);
    s = await state();
    check(`${where}: on the last screen a tap on nothing does nothing`, s.shell === 'cleared' && s.level === 'seventeen', JSON.stringify(s));
    await tapOn((t) => t.on === 'again', 'AGAIN');
    s = await state();
    check(`${where}: on the last screen a tap on AGAIN plays Sluice again`, s.shell === 'playing' && s.level === 'seventeen' && s.time < 0.5, JSON.stringify(s));
    await clear();
    await tapOn((t) => t.on === 'menu', 'MENU');
    s = await state();
    check(`${where}: on the last screen a tap on MENU goes to the title`, s.shell === 'title' && s.time === 0, JSON.stringify(s));
    check(`${where}: no errors on the last screen`, tool.errors.length === 0, tool.errors.join(' | '));
    await tool.close();
  }
}
safeNow = null;

console.log("\n-- the curtain by thumb: SKIP's size and place at both sizes and each notch side, a thumb on it, and held upright");
for (const size of SIZES) {
  for (const [side, inset] of Object.entries(SIDES)) {
    const where = `${size.width}x${size.height}${side === 'none' ? '' : `, notch ${side}`}`;
    const tool = await phone(size, { level: 'seventeen', curtain: true });
    const { page, read } = tool;
    await insets(page, inset);
    await page.waitForTimeout(600);
    safeNow = { x: inset.left, y: inset.top, right: size.width - inset.right, bottom: size.height - inset.bottom };
    const state = () => read(() => ({ shell: sluice.shell.state, level: sluice.level.id, time: sluice.game.time, t: sluice.curtain?.t ?? null }));
    await tool.waitGame(0.3);
    const exit = await read(() => sluice.game.parts.find((p) => p.kind === 'exit'));
    await tool.teleport(exit.x + 4, exit.y + exit.h - T.playerH);
    await tool.waitFor(() => sluice.shell.state === 'curtain', 3);
    let s = await state();
    check(`${where}: Sluice cleared is in the curtain, with its clock running`, s.shell === 'curtain' && s.t !== null, JSON.stringify(s));
    await page.waitForFunction(() => sluice.shell.since > 1.6, null, { timeout: 60000 });
    await frames(page);
    const list = await thumbs(where, 'the curtain', tool, 1);
    check(`${where}: SKIP is the one target of the curtain`, list.map((b) => nameOf(b.on)).join() === 'skip', list.map((b) => nameOf(b.on)).join());
    if (shots && side === 'none') await tool.shot(`${shots}/curtain-${where}.png`);
    if (side === 'none') {
      // Held upright the curtain's clock stands, and goes on when it is turned back.
      const upright = { width: size.height, height: size.width };
      await page.setViewportSize(upright);
      await page.waitForTimeout(200);
      const a = await state();
      await page.waitForTimeout(800);
      const b = await state();
      check(`${where}: held upright, the curtain's clock and the game's stand still`, a.shell === 'curtain' && b.shell === 'curtain' && b.t === a.t && b.time === a.time, `${a.t} then ${b.t}`);
      await page.setViewportSize(size);
      await page.waitForTimeout(800);
      const c = await state();
      check(`${where}: turned back, it goes on from where it was`, c.shell === 'curtain' && c.t > b.t, `${b.t} then ${c.t}`);
      await insets(page, inset);
      await page.waitForTimeout(300);
    }
    await tapAt(page, await targetBox(tool, (t) => t.on === 'skip'));
    await frames(page);
    s = await state();
    check(`${where}: a thumb on SKIP skips the curtain, to the last screen`, s.shell === 'cleared' && s.level === 'seventeen', JSON.stringify(s));
    check(`${where}: no errors in the curtain`, tool.errors.length === 0, tool.errors.join(' | '));
    await tool.close();
  }
}
safeNow = null;

console.log('\n     the smallest target on each screen, CSS pixels');
for (const line of thumbTable) say(line);

console.log('\n-- ten levels, made up for the check, paged by thumb');
{
  // Level one under ten names: the registry served with them in place of its own list.
  const REGISTRY = readFileSync(new URL('../src/levels/index.js', import.meta.url), 'utf8');
  const ids = Array.from({ length: 9 }, (_, i) => `m${i + 2}`);
  const served = REGISTRY.replace(/^import (?!one\b)\w+ from '\.\/\w+\.js';\n/gm, '').replace(
    /export const LEVELS = \[[^\]]*\];/,
    `${ids.map((id, i) => `const ${id} = { id: '${id}', name: 'Level ${i + 2}', build: () => one.build() };`).join('\n')}\nexport const LEVELS = [one, ${ids.join(', ')}];`,
  );
  for (const size of SIZES) {
    const where = `${size.width}x${size.height}`;
    const tool = await phone(size, { title: true });
    const { page, read } = tool;
    await page.route('**/src/levels/index.js', (route) => route.fulfill({ contentType: 'text/javascript', body: served }));
    await read(() => localStorage.clear());
    await page.reload();
    await page.waitForFunction(() => window.sluice, null, { timeout: 60000 });
    await page.waitForTimeout(400);
    const title = () => read(() => ({ top: sluice.title.top, chosen: sluice.title.chosen, state: sluice.shell.state, levels: sluice.levels.length }));
    const listed = async () => (await drawnTargets(read)).filter((t) => Number.isInteger(t.on?.level)).map((t) => t.on.level);
    const arrows = async () => (await drawnTargets(read)).filter((t) => t.on?.page).map((t) => t.on.page).join();
    let t = await title();
    const first = await listed();
    check(`${where}: ten levels, ${PER_PAGE} shown at once, with an arrow on and none back`, t.levels === 10 && first.join() === '0,1,2,3,4,5' && (await arrows()) === '1', `${t.levels} levels, shown ${first.join()}, arrows ${await arrows()}`);
    await thumbs(where, 'the title with ten levels', tool, PER_PAGE + 3);
    if (shots) await tool.shot(`${shots}/title-ten-${where}.png`);
    // A thumb drawn across the grid turns nothing and starts nothing: there is no drag.
    const cdp = await page.context().newCDPSession(page);
    const [x, y] = middle(await targetBox(tool, (t) => t.on?.level === 2));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
    for (let i = 1; i <= 8; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - 15 * i, id: 1 }] });
      await frames(page, 1);
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await frames(page);
    await cdp.detach();
    t = await title();
    check(`${where}: a thumb drawn up the grid turns nothing, and starts and chooses nothing`, t.top === 0 && t.chosen === 0 && t.state === 'title', JSON.stringify(t));
    await tapAt(page, await targetBox(tool, (t) => t.on?.page === 1));
    await frames(page);
    t = await title();
    const second = await listed();
    check(`${where}: a tap on the arrow on turns to the next page, choosing nothing, with an arrow back and none on`, t.top === PER_PAGE && t.chosen === 0 && t.state === 'title' && second.join() === '6,7,8,9' && (await arrows()) === '-1', JSON.stringify({ ...t, shown: second, arrows: await arrows() }));
    await thumbs(where, 'the second page of ten levels', tool, 4 + 3);
    if (shots) await tool.shot(`${shots}/title-ten-end-${where}.png`);
    await tapAt(page, await targetBox(tool, (t) => t.on?.level === 7));
    await frames(page);
    t = await title();
    check(`${where}: a tap on a shut level on the next page chooses it and does not start it`, t.chosen === 7 && t.state === 'title' && t.top === PER_PAGE, JSON.stringify(t));
    await tapAt(page, await targetBox(tool, (t) => t.on?.page === -1));
    await frames(page);
    t = await title();
    check(`${where}: a tap on the arrow back turns back to the first page`, t.top === 0 && t.chosen === 7 && t.state === 'title', JSON.stringify(t));
    check(`${where}: no errors with ten levels`, tool.errors.length === 0, tool.errors.join(' | '));
    await tool.close();
  }
}

console.log('\n-- with the liquid and the post pass, on the CPU adapter');
{
  // Every check above runs in dry mode, where the layers are canvases of their own. With the post
  // pass on, as on any phone that has WebGPU, they are hidden and drawn onto one screen, and a touch
  // must still be found on what the readouts drew: a phone's touches were once all taken for touches
  // on nothing, because they were measured on the readouts' hidden canvas. One page, a few real taps.
  const size = SIZES[1];
  const where = `${size.width}x${size.height}, soft`;
  const tool = await open({ mode: 'soft', title: true, viewport: size, context: PHONE });
  const { page, read } = tool;
  await page.waitForTimeout(1500);
  const state = () => read(() => ({ shell: sluice.shell.state, level: sluice.level.id, chosen: sluice.title.chosen, time: sluice.game.time }));
  const layers = await read(() => ({ posted: sluice.posted, hud: document.getElementById('hud').hidden, screen: !document.getElementById('screen').hidden }));
  check(`${where}: the post pass is on, the readouts' canvas hidden and the screen shown`, layers.posted && layers.hud && layers.screen, JSON.stringify(layers));
  const tapOn = async (test, what) => {
    const box = await targetBox(tool, test);
    if (!box) return check(`${where}: there is ${what} to tap`, false);
    await tapAt(page, box);
    await frames(page);
  };
  await tapOn((t) => t.on?.level === 0, "level one's button");
  let s = await state();
  check(`${where}: a real tap on level one's button starts level one`, s.shell === 'playing' && s.level === LEVELS[0].id && s.chosen === 0, JSON.stringify(s));
  // Begun by the test API if the tap did not, so that NEXT is still tried: the clock waited on
  // below stands still on the title.
  if (s.shell === 'title') await read(() => sluice.start());
  if (LEVELS.length > 1) {
    await tool.waitGame(0.3);
    const exit = await read(() => sluice.game.parts.find((p) => p.kind === 'exit'));
    await tool.teleport(exit.x + 4, exit.y + exit.h - T.playerH);
    await tool.waitFor(() => sluice.shell.state === 'cleared', 5);
    await page.waitForFunction(() => sluice.shell.since > 1.6, null, { timeout: 60000 });
    await frames(page);
    await tapOn((t) => t.on === 'next', 'NEXT');
    await page.waitForFunction(() => sluice.shell.state !== 'cleared', null, { timeout: 30000 }).catch(() => {});
    s = await state();
    check(`${where}: a real tap on NEXT on the cleared screen plays the next level`, s.shell === 'playing' && s.level === LEVELS[1].id && s.chosen === 1, JSON.stringify(s));
    if (shots) await tool.shot(`${shots}/next-soft-${size.width}x${size.height}.png`);
  }
  check(`${where}: no errors`, tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}

console.log('\n-- held upright');
for (const size of SIZES) {
  const where = `${size.width}x${size.height}`;
  const upright = { width: size.height, height: size.width };
  const tool = await phone(size);
  const { page, read } = tool;
  const state = () => read(() => ({ shell: sluice.shell.state, time: sluice.game.time }));
  const card = () => page.locator('#rotate').isVisible();
  check(`${where}: on its side, no card`, !(await card()));
  await tool.waitGame(1.5);
  await page.setViewportSize(upright);
  await page.waitForTimeout(200);
  const paused = await state();
  check(`${where}: turned upright while playing, the card shows and the game is paused`, (await card()) && paused.shell === 'paused', JSON.stringify(paused));
  if (shots) await tool.shot(`${shots}/upright-${where}.png`);
  await page.touchscreen.tap(upright.width / 2, upright.height / 2);
  await page.waitForTimeout(1000);
  const still = await state();
  check(`${where}: upright, the clock stands still for a second, and a tap on the card does not go on`, still.shell === 'paused' && still.time === paused.time, `${paused.time.toFixed(3)} then ${still.time.toFixed(3)}`);
  // The game's state read the moment the turn back is told of, after the page's own answer to it.
  await read(() => matchMedia('(orientation: portrait)').addEventListener('change', () => (window.turnedBack = { shell: sluice.shell.state, time: sluice.game.time }), { once: true }));
  await page.setViewportSize(size);
  await page.waitForFunction(() => window.turnedBack);
  const back = await read(() => window.turnedBack);
  await page.waitForTimeout(600);
  const on = await state();
  check(`${where}: turned back, the card goes and the game goes on from where it was, not restarted`, !(await card()) && back.shell === 'playing' && back.time === paused.time && on.time > back.time, `clock ${paused.time.toFixed(3)} upright, ${back.time.toFixed(3)} on turning back, ${on.time.toFixed(3)} a moment later`);
  await read(() => sluice.pause());
  await page.setViewportSize(upright);
  await page.waitForTimeout(200);
  await page.setViewportSize(size);
  await page.waitForTimeout(200);
  check(`${where}: a pause by hand is still a pause after a turn and back`, (await state()).shell === 'paused');
  check(`${where}: no errors`, tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
  const title = await phone(size, { title: true });
  await title.page.setViewportSize(upright);
  await title.page.waitForTimeout(200);
  const t1 = await title.read(() => sluice.shell.state);
  await title.page.setViewportSize(size);
  await title.page.waitForTimeout(200);
  const t2 = await title.read(() => sluice.shell.state);
  check(`${where}: the title turned upright and back is the title`, t1 === 'title' && t2 === 'title', `${t1} then ${t2}`);
  await title.close();
}

console.log('\n-- the governor');
{
  const q = (tool) => tool.read(() => ({ quality: sluice.quality, governor: sluice.governor.quality, pinned: sluice.governor.pinned }));
  const ph = await phone(SIZES[1], { governor: true });
  const start = await q(ph);
  check('on a phone the governor starts at tier 1', start.quality === 1 && start.governor === 1 && !start.pinned, JSON.stringify(start));
  const raised = await ph.read(() => {
    for (let i = 0; i < 2000 && sluice.governor.quality < 2; i++) sluice.governor.feed(12);
    return sluice.governor.quality;
  });
  check('and quick frames raise it to 2', raised === 2, `${raised}`);
  await ph.close();
  const desk = await open({ mode: 'dry', governor: true });
  const d = await q(desk);
  check('on a desk it starts at tier 2, as it did', d.quality === 2 && d.governor === 2 && !d.pinned, JSON.stringify(d));
  check('and the desk has no on-screen buttons', !(await desk.page.locator('#touch').isVisible()));
  await desk.close();
  for (const n of [0, 2]) {
    const held = await phone(SIZES[1], { query: `quality=${n}` });
    const h = await q(held);
    check(`on a phone ?quality=${n} holds it at ${n}`, h.quality === n && h.pinned, JSON.stringify(h));
    await held.close();
  }
}

console.log('\n-- the loading picture, covering the whole screen');
// The picture is the whole viewport on a phone or a tablet, with no notch and with one on either side,
// while the frame stays 16 by 9 inside the safe area; it is drawn over the thumbs' buttons, and under the
// upright card. Its pointer-events are put back for the measure, since elementFromPoint skips a thing
// that is not hit, and so are the buttons', which are not hit on the title.
const IPAD = { width: 1180, height: 820 };
const cover = async (size, side) => {
  const tool = await phone(size, { title: true, loading: true, query: 'hold=8' });
  await tool.page.waitForFunction(() => sluice.shell.clock > 0.3, null, { timeout: 20000 });
  const inset = SIDES[side];
  await insets(tool.page, inset);
  await frames(tool.page, 3);
  const box = await tool.read(() => {
    const [img, frame] = ['loading', 'frame'].map((id) => document.getElementById(id));
    const [a, f] = [img.getBoundingClientRect(), frame.getBoundingClientRect()];
    img.style.pointerEvents = 'auto';
    document.querySelectorAll('#touch button').forEach((b) => (b.style.pointerEvents = 'auto'));
    const left = document.getElementById('left').getBoundingClientRect();
    const top = document.elementFromPoint(left.x + left.width / 2, left.y + left.height / 2);
    return {
      img: [a.x, a.y, a.width, a.height],
      frame: [f.x, f.y, f.width, f.height],
      state: sluice.loading.state,
      fit: getComputedStyle(img).objectFit,
      over: top?.id,
      vw: innerWidth,
      vh: innerHeight,
    };
  });
  return { tool, box, inset };
};
for (const size of [...SIZES, IPAD]) {
  for (const side of size === IPAD ? ['none'] : Object.keys(SIDES)) {
    const { tool, box, inset } = await cover(size, side);
    const at = `${size.width}x${size.height}${side === 'none' ? '' : `, notch ${side}`}`;
    check(`${at}: the picture's box is the whole viewport to the pixel, covering, and it is up`, box.state === 'up' && box.fit === 'cover' && [0, 0, box.vw, box.vh].every((v, i) => Math.abs(v - box.img[i]) < 0.01), `${box.img.map((v) => r1(v))} in ${box.vw}x${box.vh}`);
    const [x, y, w, h] = box.frame;
    check(`${at}: the frame is still 16 by 9, inside the safe area across and inside the screen down`, Math.abs(w / h - 16 / 9) < 0.01 && x >= inset.left - 0.01 && x + w <= size.width - inset.right + 0.01 && y >= -0.01 && y + h <= size.height + 0.01, box.frame.map((v) => r1(v)).join(','));
    check(`${at}: the picture is drawn over the thumbs' buttons`, box.over === 'loading', `on top at the left button: ${box.over}`);
    await tool.close();
  }
}
{
  // Held upright, the card is over the picture.
  const tool = await phone({ width: 390, height: 844 }, { title: true, loading: true, query: 'hold=8' });
  await tool.page.waitForFunction(() => window.sluice, null, { timeout: 20000 });
  await frames(tool.page, 3);
  const top = await tool.read(() => {
    document.getElementById('loading').style.pointerEvents = 'auto';
    const r = document.getElementById('loading').getBoundingClientRect();
    return { at: document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('#rotate')?.id ?? document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.id, img: [r.width, r.height], vw: innerWidth, vh: innerHeight };
  });
  check('held upright: the card is over the picture', top.at === 'rotate', `on top at the middle: ${top.at}`);
  check('held upright: the picture is the whole viewport', Math.abs(top.img[0] - top.vw) < 0.01 && Math.abs(top.img[1] - top.vh) < 0.01, `${top.img.map((v) => r1(v))} in ${top.vw}x${top.vh}`);
  await tool.close();
}

console.log('\n-- from a sub-path, and from the home screen');
{
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const absolute = [...html.matchAll(/\b(?:src|href)="(\/[^"]*)"/g)].map((m) => m[1]);
  const manifestText = readFileSync(new URL('../manifest.json', import.meta.url), 'utf8');
  const fromRoot = [...manifestText.matchAll(/"(?:src|start_url|scope|id)":\s*"(\/[^"]*)"/g)].map((m) => m[1]);
  check('no address in index.html or the manifest begins with /', absolute.length === 0 && fromRoot.length === 0, [...absolute, ...fromRoot].join(' '));

  // The folder served under a prefix, and nothing outside it: whatever is asked for outside it is noted.
  const PREFIX = '/games/sluice/';
  const inner = await serve(0);
  const outside = [];
  const server = createServer(async (req, res) => {
    if (!req.url.startsWith(PREFIX)) {
      outside.push(req.url);
      return res.writeHead(404).end();
    }
    const r = await fetch(`http://localhost:${inner.address().port}/${req.url.slice(PREFIX.length)}`);
    res.writeHead(r.status, { 'content-type': r.headers.get('content-type') ?? 'application/octet-stream' });
    res.end(Buffer.from(await r.arrayBuffer()));
  });
  await new Promise((done) => server.listen(0, done));
  const base = `http://localhost:${server.address().port}${PREFIX}`;
  const browser = await chromium.launch({ channel: 'chromium', args: ['--disable-gpu'] });
  const page = await browser.newPage({ viewport: SIZES[1], ...PHONE });
  const failedLoads = [];
  page.on('response', (r) => r.status() >= 400 && failedLoads.push(`${r.status()} ${r.url()}`));
  page.on('requestfailed', (r) => failedLoads.push(`failed ${r.url()}`));
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}?dry&play&quality=2`);
  await page.waitForFunction(() => window.sluice, null, { timeout: 60000 });
  await page.waitForTimeout(500);
  // The manifest and its icons as the page names them, asked for through the prefix like everything else.
  const found = await page.evaluate(async () => {
    const link = document.querySelector('link[rel=manifest]');
    const r = await fetch(link.href);
    const m = r.ok ? await r.json() : null;
    const touchIcon = document.querySelector('link[rel=apple-touch-icon]')?.href ?? null;
    return { url: link.href, m, touchIcon, icons: (m?.icons ?? []).map((i) => ({ ...i, href: new URL(i.src, link.href).href })) };
  });
  // A manifest the page could not reach is failed above; the rest is still checked, from the folder.
  if (!found.m) {
    found.m = JSON.parse(manifestText);
    found.icons = found.m.icons.map((i) => ({ ...i, href: new URL(i.src, `${base}manifest.json`).href }));
  }
  for (const i of [...found.icons.map((i) => i.href), found.touchIcon].filter(Boolean)) await page.evaluate((u) => fetch(u), i);
  const running = await page.evaluate(() => sluice.shell.state === 'playing' && sluice.game.time > 0);
  check(`served under ${PREFIX}, the game runs and nothing outside the prefix is asked for`, running && outside.length === 0 && failedLoads.length === 0 && errors.length === 0, [...outside.map((u) => 'outside: ' + u), ...failedLoads, ...errors].join(' | ') || `manifest at ${found.url}`);
  await browser.close();

  const m = found.m;
  check('the manifest names the game, stands fullscreen and on its side, in the game\'s colours, and starts where it is', m.name === 'Aquaclysm' && m.short_name === 'Aquaclysm' && m.display === 'fullscreen' && m.orientation === 'landscape' && m.background_color === '#0b0c14' && m.theme_color === '#0b0c14' && m.start_url === './' && m.scope === './', JSON.stringify({ name: m.name, display: m.display, orientation: m.orientation, start: m.start_url }));
  // The pixel icon as index.html draws it: sixteen by sixteen cells.
  const svg = decodeURIComponent(html.match(/rel="icon" href="data:image\/svg\+xml,([^"]+)"/)[1]);
  const grid = Array.from({ length: 16 }, () => Array(16).fill(null));
  for (const r of svg.matchAll(/<rect ([^>]*)\/>/g)) {
    const a = Object.fromEntries([...r[1].matchAll(/(\w+)='([^']*)'/g)].map((x) => [x[1], x[2]]));
    for (let j = +(a.y ?? 0); j < +(a.y ?? 0) + +a.height; j++) for (let i = +(a.x ?? 0); i < +(a.x ?? 0) + +a.width; i++) grid[j][i] = a.fill;
  }
  const hex = (d, k) => '#' + [0, 1, 2].map((n) => d[k + n].toString(16).padStart(2, '0')).join('');
  // Says whether a PNG is the pixel icon, `scale` pixels a cell, centred on the icon's own ground.
  const pixelIcon = (png, scale) => {
    const off = (png.width - 16 * scale) / 2;
    for (let y = 0; y < png.height; y++)
      for (let x = 0; x < png.width; x++) {
        const want = grid[Math.floor((y - off) / scale)]?.[Math.floor((x - off) / scale)] ?? grid[0][0];
        const k = (y * png.width + x) * 4;
        if (hex(png.data, k) !== want || png.data[k + 3] !== 255) return false;
      }
    return true;
  };
  const get = async (href) => PNG.sync.read(Buffer.from(await (await fetch(href.replace(/^http:\/\/localhost:\d+\/games\/sluice\//, `http://localhost:${inner.address().port}/`))).arrayBuffer()));
  const icons = [];
  for (const icon of found.icons) {
    const png = await get(icon.href);
    const [w, h] = icon.sizes.split('x').map(Number);
    const scale = icon.purpose === 'maskable' ? 20 : w / 16;
    const crisp = Number.isInteger(scale) && pixelIcon(png, scale);
    // A maskable icon keeps its picture inside the middle circle, four fifths across, that a launcher may cut it to.
    let kept = true;
    if (icon.purpose === 'maskable')
      for (let y = 0; y < png.height; y++)
        for (let x = 0; x < png.width; x++) if (hex(png.data, (y * png.width + x) * 4) !== grid[0][0] && Math.hypot(x + 0.5 - w / 2, y + 0.5 - h / 2) > 0.4 * w) kept = false;
    icons.push({ src: icon.src, ok: png.width === w && png.height === h && icon.type === 'image/png' && crisp && kept, said: `${icon.src} ${png.width}x${png.height} ${icon.purpose}${crisp ? ' crisp' : ' NOT the pixel icon in whole pixels'}${kept ? '' : ' outside the safe circle'}` });
  }
  const has = (s, p) => found.icons.some((i) => i.sizes === s && i.purpose === p);
  check('the manifest has PNG icons at 192 and 512, and a maskable one', has('192x192', 'any') && has('512x512', 'any') && has('512x512', 'maskable'));
  check('each is the pixel icon in whole pixels, at the size it says, the maskable one inside its circle', icons.every((i) => i.ok), icons.map((i) => i.said).join('; '));
  const touch = found.touchIcon && (await get(found.touchIcon));
  check('an apple-touch-icon of 180, the pixel icon at 11 pixels a cell', touch && touch.width === 180 && pixelIcon(touch, 11), found.touchIcon ?? 'none');
  const metas = ['viewport', 'mobile-web-app-capable', 'apple-mobile-web-app-capable', 'apple-mobile-web-app-title', 'apple-mobile-web-app-status-bar-style', 'theme-color'];
  const missing = metas.filter((n) => !html.includes(`name="${n}"`));
  check('the meta a phone asks for is in index.html, and the page may go under a notch', missing.length === 0 && /viewport-fit=cover/.test(html), missing.join(', '));
  server.close();
  inner.close();
}

console.log(failed ? `\n${failed} FAILED` : '\nall held');
process.exit(failed ? 1 : 0);
