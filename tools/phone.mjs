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
//   node tools/phone.mjs --shots tmp/phone  and pictures of play (the freeze and down buttons showing), the
//                                          title, pause and the portrait card, at both sizes
//
// What it checks:
//   - every on-screen button, at both sizes, with no notch, a notch on the left and one on the
//     right (the safe area emulated): at least 48 pixels each way, inside the safe area, over no
//     other button, over none of the readouts (the band they are kept to and every pixel they
//     drew), and the freeze button's middle between 56 and 96 pixels from the jet's, to its left
//     and above, and the down burn's as far, over it; the
//     readouts inside the safe area; no button over the player where they stand at the start of
//     each level; and the share of the picture the buttons cover, said, not judged
//   - left, right, jet, freeze and down held at once by five touches, each let go on its own
//   - the down burn's button shown only while the game wants it: standing on level two's thin ice
//     and not on the rock beside it
//   - the title's list, pause and the cleared screen, worked by taps alone; and every thing drawn
//     to be touched on the title, the settings screen (from the title and from the pause, and
//     with its controls line and list once a key is pressed), the pause and the cleared screen, measured as its target: 48 pixels each way at the least, and
//     none over another
//   - ten made-up levels on the title: two lines at once, turned by a thumb drawn up and down the
//     list and by its arrows, and a stroke starting nothing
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
import { mkdirSync, readFileSync } from 'node:fs';
import { open } from './browser.mjs';
import { serve } from '../serve.mjs';
import { HUD } from '../src/hud.js';
import { T } from '../src/tuning.js';
import { LEVELS } from '../src/levels/index.js';
import { SHELL } from '../src/shell.js';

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
// Every control the game may want shown, wanted: the freeze said so, and the down burn held so,
// since the game works out its own each step from where the player is.
const WANT = () => {
  sluice.game.wants.freeze = true;
  Object.defineProperty(sluice.game.wants, 'down', { get: () => true, set() {}, configurable: true, enumerable: true });
};
const STEER = ['left', 'right', 'jet', 'freeze', 'down'];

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
    const r = c.getBoundingClientRect();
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

// The readouts' layer on screen: its box in CSS pixels, and CSS pixels to one of its own.
const frameOf = (page) =>
  page.evaluate(() => {
    const c = document.getElementById('hud');
    const r = c.getBoundingClientRect();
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
async function thumbs(where, screen, tool, want) {
  const { frame, k } = await frameOf(tool.page);
  const list = (await drawnTargets(tool.read)).map((t) => ({ on: t.on, ...toScreen(frame, k, t) }));
  const small = list.filter((b) => b.width < SMALLEST || b.height < SMALLEST);
  const both = [];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (over(list[i], list[j])) both.push(`${nameOf(list[i].on)} and ${nameOf(list[j].on)}`);
  const w = Math.min(...list.map((b) => b.width));
  const h = Math.min(...list.map((b) => b.height));
  thumbTable.push(`${where.padEnd(8)} ${screen.padEnd(26)} ${String(list.length).padStart(2)} targets, the narrowest ${r1(w)} and the shortest ${r1(h)}`);
  check(
    `${where}: on ${screen}, every thing to be touched is ${SMALLEST} pixels each way at the least, and none is over another`,
    list.length >= want && small.length === 0 && both.length === 0,
    `${list.length} of ${want} or more; narrowest ${r1(w)}, shortest ${r1(h)}${small.length ? '; small: ' + small.map((b) => `${nameOf(b.on)} ${boxText(b)}`).join('; ') : ''}${both.length ? '; over each other: ' + both.join('; ') : ''}`,
  );
  return list;
}
const targetBox = async (tool, test) => {
  const { frame, k } = await frameOf(tool.page);
  const t = (await drawnTargets(tool.read)).find(test);
  return t && toScreen(frame, k, t);
};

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
    check(`${at}: every button is shown while playing with the freeze and the down burn wanted`, ids === 'again,down,freeze,full,jet,left,mute,pause,right', ids);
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
    const freeze = list.find((b) => b.id === 'freeze');
    const [jx, jy] = middle(jet);
    const [fx, fy] = middle(freeze);
    const apart = Math.hypot(jx - fx, jy - fy);
    check(`${at}: the freeze button's middle is ${REACH[0]} to ${REACH[1]} pixels from the jet's, to the left and above`, apart >= REACH[0] && apart <= REACH[1] && fx < jx && fy < jy, `${r1(apart)} pixels, ${r1(jx - fx)} left and ${r1(jy - fy)} up`);
    const [dx, dy] = middle(list.find((b) => b.id === 'down'));
    const reach = Math.hypot(jx - dx, jy - dy);
    check(`${at}: the down burn's middle is ${REACH[0]} to ${REACH[1]} pixels from the jet's, over it`, reach >= REACH[0] && reach <= REACH[1] && Math.abs(dx - jx) < 1 && dy < jy, `${r1(reach)} pixels, ${r1(jy - dy)} up and ${r1(dx - jx)} across`);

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
    say(`${at}: the buttons' boxes cover ${share(list)}% of the picture (${share(list.filter((b) => b.id !== 'freeze' && b.id !== 'down'))}% without the freeze and the down burn, whose own are ${share([freeze])}% and ${share(list.filter((b) => b.id === 'down'))}%)`);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: SIDES.none });
    await cdp.detach();
  }
  check(`${size.width}x${size.height}: no errors`, tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}
console.log('\n     size and place of every button, CSS pixels, width x height at left,top');
for (const t of table) say(`${t.at.padEnd(22)} ${t.id.padEnd(7)} ${t.box.padEnd(28)} ${t.inside ? 'inside the safe area' : 'OUTSIDE the safe area'}`);

console.log('\n-- no button over the player where they stand at the start of each level');
for (const size of SIZES) {
  for (const level of LEVELS) {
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
  for (const id of ['left', 'jet', 'right', 'freeze', 'down']) {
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
  const order = ['jet', 'down', 'left', 'freeze', 'right'];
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
  check(`${size.width}x${size.height}: left, right, jet, freeze and down held at once by five touches`, five, seen.slice(0, 5).join('; '));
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

console.log('\n-- every screen by thumb');
for (const size of SIZES) {
  const where = `${size.width}x${size.height}`;
  const tool = await phone(size, { title: true });
  const { page, read } = tool;
  await page.waitForTimeout(600);
  const state = () => read(() => ({ shell: sluice.shell.state, level: sluice.level.id, time: sluice.game.time, chosen: sluice.title.chosen }));
  const hud = await readouts(page);
  const targets = await read(() => sluice.title.targets);
  // A phone lists `SHELL.rowsTouch` levels at once: the lines there are, the way into the settings,
  // and an arrow to turn the list when there are more levels than lines.
  const listed = Math.min(LEVELS.length, SHELL.rowsTouch);
  const line = (i) => toScreen(hud.frame, hud.k, targets.find((t) => t.on?.level === i));
  const lines = LEVELS.slice(0, listed).map((l, i) => line(i));
  await thumbs(where, 'the title', tool, listed + 1 + (LEVELS.length > listed ? 1 : 0));
  if (shots) await tool.shot(`${shots}/title-${where}.png`);
  // The settings screen from the title, every choice, put back and back.
  await tapAt(page, await targetBox(tool, (t) => t.on?.settings === 'open'));
  await frames(page);
  check(`${where}: a tap on the title's entry opens the settings`, (await read(() => sluice.settings.open)) === true);
  await thumbs(where, 'the settings screen', tool, 11);
  if (shots) await tool.shot(`${shots}/settings-${where}.png`);
  await tapAt(page, await targetBox(tool, (t) => t.on?.settings === 'back'));
  await frames(page);
  check(`${where}: a tap on back leaves it for the title`, (await read(() => sluice.settings.open)) === false && (await state()).shell === 'title');
  // A key pressed (a keyboard on the phone): the settings show the controls line, and its list.
  await page.keyboard.press('KeyO');
  await frames(page);
  await thumbs(where, 'the settings, a key pressed', tool, 12);
  await tapAt(page, await targetBox(tool, (t) => t.on?.settings === 'controls'));
  await frames(page);
  check(`${where}: with a key pressed, a tap on the controls line opens the list of controls`, !!(await read(() => sluice.settings.controls)));
  await thumbs(where, 'the list of controls', tool, 13);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await frames(page);
  check(`${where}: Escape twice leaves the list and the settings`, (await read(() => sluice.settings.open)) === false && (await state()).shell === 'title');
  if (LEVELS.length > 1) {
    await tapAt(page, lines[1]);
    await frames(page);
    const s = await state();
    check(`${where}: on the title, a tap on a shut level chooses it and does not start it`, s.shell === 'title' && s.chosen === 1, JSON.stringify(s));
  }
  await tapAt(page, lines[0]);
  await frames(page);
  let s = await state();
  check(`${where}: a tap on level one's line chooses it and starts it`, s.shell === 'playing' && s.level === LEVELS[0].id && s.chosen === 0, JSON.stringify(s));
  await tool.waitGame(1.5);
  const button = async (id) => (await buttons(page)).find((b) => b.id === id);
  await read(WANT);
  await frames(page, 3);
  if (shots) await tool.shot(`${shots}/play-freeze-${where}.png`);
  await tapAt(page, await button('pause'));
  await frames(page);
  s = await state();
  check(`${where}: the pause button pauses`, s.shell === 'paused', JSON.stringify(s));
  // The steering fades out over a quarter of a second.
  await page.waitForTimeout(350);
  if (shots) await tool.shot(`${shots}/pause-${where}.png`);
  const shown = (await buttons(page)).map((b) => b.id).sort().join(',');
  check(`${where}: paused, the restart, sound and fullscreen buttons are there, the steering is not`, shown === 'again,full,mute', shown);
  await thumbs(where, 'the pause', tool, 1);
  await tapAt(page, await targetBox(tool, (t) => t.on?.settings === 'open'));
  await frames(page);
  await thumbs(where, 'the settings from the pause', tool, 11);
  await tapAt(page, await targetBox(tool, (t) => t.on?.settings === 'back'));
  await frames(page);
  check(`${where}: the settings opened from the pause go back to it`, (await read(() => sluice.settings.open)) === false && (await state()).shell === 'paused');
  await page.touchscreen.tap(hud.frame.x + hud.frame.width / 2, hud.frame.y + hud.frame.height / 2);
  await frames(page);
  s = await state();
  check(`${where}: paused, a tap on the picture goes on`, s.shell === 'playing', JSON.stringify(s));
  await tool.waitGame(0.5);
  await tapAt(page, await button('pause'));
  await frames(page);
  const before = (await state()).time;
  await tapAt(page, await button('again'));
  await frames(page);
  s = await state();
  check(`${where}: paused, the restart button starts the level again`, s.shell === 'playing' && s.time < before && s.time < 0.5, `${before.toFixed(2)} then ${s.time.toFixed(2)}`);

  // Cleared: stepped into the exit, then a tap goes again; cleared again, the next level's line goes on.
  const clear = async () => {
    const exit = await read(() => sluice.game.parts.find((p) => p.kind === 'exit'));
    await tool.teleport(exit.x + 4, exit.y + exit.h - T.playerH);
    await tool.waitFor(() => sluice.shell.state === 'cleared', 3);
    await page.waitForTimeout(1800);
    await frames(page);
  };
  await clear();
  s = await state();
  check(`${where}: the cleared screen comes up at the exit`, s.shell === 'cleared', JSON.stringify(s));
  await page.touchscreen.tap(hud.frame.x + hud.frame.width / 2, hud.frame.y + hud.frame.height * 0.3);
  await frames(page);
  s = await state();
  check(`${where}: cleared, a tap on the picture goes again`, s.shell === 'playing' && s.level === LEVELS[0].id && s.time < 0.5, JSON.stringify(s));
  if (LEVELS.length > 1) {
    await tool.waitGame(0.3);
    await clear();
    await thumbs(where, 'the cleared screen', tool, 1);
    if (shots) await tool.shot(`${shots}/cleared-${where}.png`);
    const box = await targetBox(tool, (t) => t.on === 'onward');
    if (box) await tapAt(page, box);
    await frames(page);
    s = await state();
    check(`${where}: cleared, a tap on the next level's line goes on to it`, s.shell === 'playing' && s.level === LEVELS[1].id, JSON.stringify(s));
    // The record now has level one cleared: after a reload the second level is open and a tap starts it.
    await page.reload();
    await page.waitForFunction(() => window.sluice, null, { timeout: 60000 });
    await page.waitForTimeout(600);
    const t2 = (await read(() => sluice.title.targets)).find((t) => t.on?.level === 1);
    await tapAt(page, toScreen(hud.frame, hud.k, t2));
    await frames(page);
    s = await state();
    check(`${where}: once open, a tap on the second level's line on the title chooses it and starts it`, s.shell === 'playing' && s.level === LEVELS[1].id && s.chosen === 1, JSON.stringify(s));
  }
  check(`${where}: no errors`, tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}

console.log('\n     the smallest target on each screen, CSS pixels');
for (const line of thumbTable) say(line);

console.log('\n-- ten levels, made up for the check, turned by thumb');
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
    let t = await title();
    const first = await listed();
    check(`${where}: ten levels, two listed at once`, t.levels === 10 && first.join() === '0,1', `${t.levels} levels, listed ${first.join()}`);
    await thumbs(where, 'the title with ten levels', tool, 4);
    // A thumb drawn up the list by this many lines' height, in small steps, from the middle of the
    // first line listed: Chromium makes pointer events of the touches.
    const cdp = await page.context().newCDPSession(page);
    const stroke = async (lines) => {
      const { k } = await frameOf(page);
      const top = (await title()).top;
      const [x, y] = middle(await targetBox(tool, (t) => t.on?.level === top));
      const step = (HUD.levelsGapTouch * k * lines) / 8;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
      for (let i = 1; i <= 8; i++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - step * i, id: 1 }] });
        await frames(page, 1);
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await frames(page);
    };
    await stroke(2.4);
    t = await title();
    const after = await listed();
    check(`${where}: a thumb drawn up the list two lines and a bit turns it two, and starts and chooses nothing`, t.top === 2 && t.chosen === 0 && t.state === 'title' && after.join() === '2,3', JSON.stringify({ ...t, listed: after }));
    await stroke(-1.2);
    t = await title();
    check(`${where}: drawn down a line and a bit, it turns back one`, t.top === 1 && t.chosen === 0 && t.state === 'title', JSON.stringify(t));
    await stroke(30);
    t = await title();
    check(`${where}: drawn up a long way, it stops at the last two`, t.top === 8 && (await listed()).join() === '8,9' && t.state === 'title', JSON.stringify(t));
    if (shots) await tool.shot(`${shots}/title-ten-end-${where}.png`);
    await tapAt(page, await targetBox(tool, (t) => t.on?.page === -1));
    await frames(page);
    t = await title();
    check(`${where}: a tap on the arrow up turns it back two`, t.top === 6 && t.chosen === 0 && t.state === 'title', JSON.stringify(t));
    await tapAt(page, await targetBox(tool, (t) => t.on?.level === 7));
    await frames(page);
    t = await title();
    check(`${where}: a tap on a shut level turned into view chooses it and does not start it`, t.chosen === 7 && t.state === 'title' && t.top === 6, JSON.stringify(t));
    await cdp.detach();
    check(`${where}: no errors with ten levels`, tool.errors.length === 0, tool.errors.join(' | '));
    await tool.close();
  }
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

console.log('\n-- the loading picture, at both sizes');
for (const size of SIZES) {
  // The hold is long, so that the picture is still up when it is measured.
  const tool = await phone(size, { title: true, loading: true, query: 'hold=8' });
  await tool.page.waitForFunction(() => sluice.shell.clock > 0.3, null, { timeout: 20000 });
  const box = await tool.read(() => {
    const [img, frame] = ['loading', 'frame'].map((id) => document.getElementById(id));
    const [a, f] = [img.getBoundingClientRect(), frame.getBoundingClientRect()];
    return { img: [a.x, a.y, a.width, a.height], frame: [f.x, f.y, f.width, f.height], state: sluice.loading.state };
  });
  check(`${size.width}x${size.height}: the picture's box is the frame's box to the pixel, and it is up`, box.state === 'up' && box.img.every((v, i) => Math.abs(v - box.frame[i]) < 0.01), `${box.img.map((v) => r1(v))} and ${box.frame.map((v) => r1(v))}`);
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
