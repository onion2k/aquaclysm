// Holds the front of house: the shell around the game, its saved record, the ghost and the
// governor. The parts that are plain logic are driven in Node with made-up times, frames and
// stores; the rest is driven in a real page in mode `dry`, which needs no GPU at all.
//
//   node tools/house.mjs                  the checks, about a minute
//   node tools/house.mjs --shots tmp/house and pictures of each screen at both sizes
//
// The menus are worked by click and by key on the real registry: a click on nothing does nothing, and
// each button does what it says.
//
// The levels are checked with made-up levels put in the registry for the length of the check
// (a second level, one with a gift in it, and lists of three and of eight), by serving the page
// another `src/levels/index.js`: nothing of it is kept.
//
// It exits non-zero when anything fails.
import './steady.mjs';
import { mkdirSync, readFileSync } from 'node:fs';
import * as shellModule from '../src/shell.js';
import { open } from './browser.mjs';
import { T } from '../src/tuning.js';
import { SHELL, PER_PAGE, medalFor, nextMedal, createSplits, splitDelta, buzzFor, createShell, createGovernor, GOVERNOR, progress, marksOf, marksAdded } from '../src/shell.js';
import { HUD } from '../src/hud.js';
import { textWidth } from '../src/font.js';
import { SAVE } from '../src/save.js';
import { loadSave, saveRun, readRecord } from './bound.js';
import { createRecorder, createGhost, cleanGhost, GHOST } from '../src/ghost.js';
import { levelById, LEVELS } from '../src/levels/index.js';
import { sizeOf } from '../src/levels/grid.js';
import { EFFECTS } from '../src/effects/index.js';
import * as KINDS from '../src/parts/index.js';

// A browser with neither liquid: WebGPU and WebGL2 taken away before the page's own scripts run (an init script).
const neither = () => {
  Object.defineProperty(navigator, 'gpu', { value: undefined, configurable: true });
  const made = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...more) {
    return kind === 'webgl2' ? null : made.call(this, kind, ...more);
  };
};

// Level one's medals and splits, which are the level's own.
const { medals: MEDALS, splits: SPLITS } = levelById('one').build();

// The registry as it is on disk, and the same with the list of levels it plays replaced by the
// one given, `code` put before it: whatever levels the registry has, the check plays only those
// it names.
const REGISTRY = readFileSync(new URL('../src/levels/index.js', import.meta.url), 'utf8');
// The other levels' imports go too, so a made-up level may take the name of a real one.
const registry = (code, list, from = REGISTRY) => from
  .replace(/^import (?!one\b)\w+ from '\.\/\w+\.js';\n/gm, '')
  .replace(/export const LEVELS = \[[^\]]*\];/, `${code}\nexport const LEVELS = [${list}];`);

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
const near = (a, b, by = 1e-9) => Math.abs(a - b) <= by;

// A store like localStorage, kept in a Map, that can be made to refuse writes.
const fakeStore = (entries = {}) => {
  const data = new Map(Object.entries(entries));
  return {
    data,
    full: false,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem(k, v) {
      if (this.full && v.length > 400) throw new Error('QuotaExceededError');
      data.set(k, String(v));
    },
    removeItem: (k) => data.delete(k),
  };
};

console.log('-- medals and splits, from made-up times');
{
  check('the medals are the level\'s, and are no longer the shell\'s', !('medals' in SHELL) && MEDALS.map((m) => `${m.name} ${m.time}`).join() === 'gold 90,silver 130,bronze 180', MEDALS.map((m) => `${m.name} ${m.time}`).join());
  const [gold, silver, bronze] = MEDALS;
  const medal = (t) => medalFor(t, MEDALS);
  check('a clock on the gold line is gold, a hair over is silver', medal(gold.time) === 'gold' && medal(gold.time + 0.01) === 'silver');
  check('the silver and bronze lines are where they say', medal(silver.time) === 'silver' && medal(bronze.time) === 'bronze' && medal(bronze.time + 0.01) === null);
  check('no clock, a negative one or not a number earns nothing', [null, undefined, 0, -3, NaN, Infinity, '50'].every((t) => medal(t) === null));
  check('a level without medals has none to win, and rubbish for medals is none', medalFor(10, undefined) === null && medalFor(10, 'gold') === null && nextMedal(10, [{ name: 'gold', time: -1 }]) === null);
  const next = nextMedal(silver.time - 5, MEDALS);
  check('the next medal up from a slow silver is gold, the gap off', next?.name === 'gold' && near(next.off, silver.time - 5 - gold.time));
  check('the next medal up from a slow bronze is silver', nextMedal(silver.time + 5, MEDALS)?.name === 'silver');
  check('there is nothing up from gold', nextMedal(gold.time - 1, MEDALS) === null);

  const s = createSplits(SPLITS);
  const made = [
    s.note({ type: 'jetOn' }, 1),
    s.note({ type: 'valve', id: 'valve1' }, 4.5),
    s.note({ type: 'valve', id: 'valve1' }, 9),
    s.note({ type: 'valve', id: 'valve2' }, 9.5),
    s.note({ type: 'gateOpen', id: 'gate' }, 20.25),
    s.note({ type: 'doorOpen', id: 'gate' }, 21),
    s.note({ type: 'win', id: 'exit' }, 99),
  ];
  check('a split is made at the first of each event from its own part, and no other', made.join() === '-1,0,-1,-1,1,-1,4' && s.times.join() === '4.5,20.25,,,99', `${made.join()}; ${s.times.join()}`);
  // A made-up level of three splits, one of them a win at its second exit: the run has three.
  const three = createSplits([
    { event: 'gem', id: 'g2', say: 'GEM' },
    { event: 'win', id: 'east', say: 'EAST' },
    { event: 'bloom', id: 's1', say: 'BLOOM' },
  ]);
  const said = [three.note({ type: 'win', id: 'west' }, 3), three.note({ type: 'gem', id: 'g2' }, 4), three.note({ type: 'win', id: 'east' }, 7), three.note({ type: 'valve', id: 'valve1' }, 8)];
  check("a level's splits are its own, as many as it says, each from its own part", three.times.length === 3 && said.join() === '-1,0,1,-1' && three.times.join() === '4,7,', `${said.join()}; ${three.times.join()}`);
  check('a level with no splits splits nowhere', createSplits([]).times.length === 0 && createSplits([]).note({ type: 'win', id: 'exit' }, 5) === -1 && createSplits().times.length === 0);
  const best = [5, 19, 40, 60, 100];
  check('a split ahead of the best is negative, behind is positive', near(splitDelta(s.times, best, 0), -0.5) && near(splitDelta(s.times, best, 1), 1.25) && near(splitDelta(s.times, best, 4), -1));
  check('a split that is missing on either side has no delta', splitDelta(s.times, best, 2) === null && splitDelta(s.times, [null, 1, 1, 1, 1], 0) === null && splitDelta(s.times, 'rubbish', 0) === null);
  check("level one's splits are its five mechanisms in order, each from its part", SPLITS.map((x) => `${x.event}@${x.id}:${x.say}`).join() === 'valve@valve1:VALVE,gateOpen@gate:GATE,liftTop@lift:LIFT,doorOpen@door:DOOR,win@exit:EXIT');
  check('the shell keeps no splits of its own', !('SPLITS' in shellModule) && !('SPLIT_NAMES' in shellModule));
  check('a buzz for a valve and a win, a hard landing, and none for a soft one or a jet', buzzFor({ type: 'valve' }) && buzzFor({ type: 'win' }) && buzzFor({ type: 'land', speed: 400 }) && !buzzFor({ type: 'land', speed: 50 }) && !buzzFor({ type: 'jetOn' }));
  check("a part's buzz is its effect's", JSON.stringify(buzzFor({ type: 'gem' })) === JSON.stringify(EFFECTS.gem.buzz.gem) && JSON.stringify(buzzFor({ type: 'gateOpen' })) === JSON.stringify(EFFECTS.bars.buzz.gateOpen));
}

console.log('-- the shell, stepped by hand');
{
  // Four levels, the last of them chosen.
  const s = createShell('title', 4, 3);
  const stand = (sh) => {
    for (let i = 0; i < Math.ceil(SHELL.clearedHold / T.step) + 1; i++) sh.tick(T.step);
  };
  check('it starts on the title', s.state === 'title');
  check('on the title Enter and Space play, and a key that is not the title\'s does nothing', s.key('Enter') === 'start' && s.key('Space') === 'start' && ['KeyQ', 'KeyX', 'KeyR', 'Escape', 'KeyN', 'ShiftLeft', 'F12', 'Tab'].every((k) => s.key(k) === null));
  check('M is the sound and F is fullscreen in every state', s.key('KeyM') === 'mute' && s.key('KeyF') === 'fullscreen');
  check('on the title B and RB answer nothing', s.key('KeyB') === null && s.pad('rb') === null);
  check('a touch on nothing on the title does nothing', s.touch('screen') === null && s.touch('restart') === null && s.touch('next') === null && s.touch('menu') === null);
  s.start();
  check('playing: Escape and P pause, R restarts, an arrow does nothing to the shell', s.key('Escape') === 'pause' && s.key('KeyP') === 'pause' && s.key('KeyR') === 'restart' && s.key('ArrowLeft') === null);
  check('playing: a touch on the screen does nothing, on the pause button pauses', s.touch('screen') === null && s.touch('pause') === 'pause');
  check('playing: B and a pad\'s RB answer note, and LB and H ask for the hint, and the other pad buttons not named so do not', s.key('KeyB') === 'note' && s.pad('rb') === 'note' && s.pad('lb') === 'hint' && s.key('KeyH') === 'hint' && s.touch({ hint: true }) === 'hint' && s.touch('note') === null);
  s.pause();
  check('paused: Escape, P and Enter go on, R restarts, Q goes to the menu, and other keys do nothing', s.key('Escape') === 'resume' && s.key('KeyP') === 'resume' && s.key('Enter') === 'resume' && s.key('KeyR') === 'restart' && s.key('KeyQ') === 'menu' && s.key('Space') === null && s.key('KeyX') === null);
  check('paused: B and RB answer nothing', s.key('KeyB') === null && s.pad('rb') === null);
  check('paused: each button does what it says, and a touch on nothing does nothing', s.touch('resume') === 'resume' && s.touch('restart') === 'restart' && s.touch({ settings: 'open' }) === 'settings' && s.touch('menu') === 'menu' && s.touch('full') === 'fullscreen' && s.touch('screen') === null && s.touch('pause') === 'resume');
  s.resume();
  s.clear();
  check('cleared: a key or a button is refused until the screen has stood', s.state === 'cleared' && s.key('Enter') === null && s.key('KeyR') === null && s.touch('again') === null && s.touch('menu') === null && s.touch('next') === null);
  stand(s);
  check('cleared on the last level: Enter, Space and N go again, R goes again, Escape goes to the menu, and there is no next', !s.onward && s.key('Enter') === 'again' && s.key('Space') === 'again' && s.key('KeyN') === 'again' && s.key('KeyR') === 'again' && s.key('Escape') === 'menu' && s.touch('next') === null);
  check('cleared, ready: B and RB answer nothing', s.key('KeyB') === null && s.pad('rb') === null);
  check('cleared: AGAIN and MENU do what they say, and a touch on nothing or a key not the screen\'s does nothing', s.touch('again') === 'again' && s.touch('menu') === 'menu' && s.touch('screen') === null && s.key('KeyX') === null && s.key('KeyP') === null);
  check('a change is said once: pausing twice changes nothing the second time', s.again() && s.pause() && !s.pause() && s.state === 'paused');
  check('the title is left only by start', !createShell().again() && !createShell().pause() && !createShell().menu());
  check('MENU goes from the pause to the title, once, and the level stays chosen', s.menu() && s.state === 'title' && s.chosen === 3 && !s.menu() && s.settings === null);
  check('MENU is not there in play', ((p) => p.start() && p.key('KeyQ') === null && p.touch('menu') === null && !p.menu() && p.state === 'playing')(createShell('title', 2)));

  // The ending's curtain: a fifth state, worked by its own keys alone, and left by `clear`.
  {
    const c = createShell('title', 4, 3);
    c.start();
    check('the curtain is entered from play, once, and the shell is in it', c.curtain() && c.state === 'curtain' && !c.curtain());
    check('in the curtain nothing is ready, and no key or touch is taken, before the hold', !c.ready && ['Enter', 'NumpadEnter', 'Space', 'Escape', 'KeyR', 'KeyP'].every((k) => c.key(k) === null) && c.pad('a') === null && c.pad('start') === null && c.touch('skip') === null);
    check('in the curtain R, P and Escape answer neither restart nor pause, even before the hold', ['KeyR', 'KeyP', 'Escape', 'KeyQ', 'KeyN'].every((k) => c.key(k) !== 'restart' && c.key(k) !== 'pause'));
    check('in the curtain M and F answer at once, as everywhere', c.key('KeyM') === 'mute' && c.key('KeyF') === 'fullscreen');
    stand(c);
    check('after the hold it is ready', c.ready && c.state === 'curtain');
    check('then Enter, NumpadEnter, Space and Escape skip it', ['Enter', 'NumpadEnter', 'Space', 'Escape'].every((k) => c.key(k) === 'skip'));
    check('in the curtain B and RB answer nothing, before the hold and after it', c.key('KeyB') === null && c.pad('rb') === null);
    check('R, P, Q, N and an arrow still answer nothing', ['KeyR', 'KeyP', 'KeyQ', 'KeyN', 'ArrowLeft', 'KeyX', 'KeyO'].every((k) => c.key(k) === null));
    check('and A, B and Start on a pad skip it, X, Y and the d-pad do not', ['a', 'b', 'start'].every((b) => c.pad(b) === 'skip') && ['x', 'y', 'select', 'up', 'down'].every((b) => c.pad(b) === null));
    check('and a touch on SKIP skips it, and on any other button or nothing does nothing', c.touch('skip') === 'skip' && ['screen', 'again', 'menu', 'next', 'restart', 'pause', 'resume', 'full'].every((t) => c.touch(t) === null));
    check('SKIP is the curtain\'s alone: nowhere else is it answered', ((p) => p.start() && p.touch('skip') === null)(createShell('title', 2)) && c.clear() && c.touch('skip') === null);
    check('clear() from the curtain is the cleared screen, which then waits its hold as it always does', c.state === 'cleared' && !c.ready && c.key('Enter') === null && (stand(c), c.key('Enter') === 'again'));
    const d = createShell('title', 4, 1);
    d.start();
    check('a shell that never calls curtain() clears from play as it did', d.clear() && d.state === 'cleared' && !d.clear() && !d.curtain());
    const e = createShell('title', 2);
    e.start();
    e.curtain();
    check('the curtain is not paused, restarted or left to the title by anything of the shell\'s', !e.pause() && !e.menu() && e.again() && e.state === 'playing');
  }

  // The title's levels are a grid, two across: left and right go a level, up and down a row.
  const four = createShell('title', 4);
  check(`the title is a grid ${SHELL.columns} across and ${SHELL.rows} down`, SHELL.columns === 2 && SHELL.rows === 3 && four.rows === 6);
  check('on the title, right and left choose the level beside, down and up the one a row under or over', JSON.stringify(four.key('ArrowRight')) === '{"choose":1}' && JSON.stringify(four.key('ArrowDown')) === '{"choose":2}' && four.key('ArrowLeft') === null && four.key('ArrowUp') === null && JSON.stringify(four.key('KeyD')) === '{"choose":1}');
  four.choose(3);
  check('and none goes off the grid', four.key('ArrowRight') === null && four.key('ArrowDown') === null && JSON.stringify(four.key('ArrowUp')) === '{"choose":1}' && JSON.stringify(four.key('ArrowLeft')) === '{"choose":2}');
  const one = createShell('title', 1);
  check('with one level, an arrow chooses nothing and Enter starts it', one.key('ArrowDown') === null && one.key('ArrowRight') === null && one.key('Enter') === 'start' && !one.onward);
  const two = createShell('title', 2);
  check('choosing goes round, and says when it changed anything', two.choose(1, true) && two.chosen === 1 && two.choose(1, true) && two.chosen === 0 && !two.choose(0) && two.choose(1) && two.chosen === 1);
  check('a level touched on the title starts it', two.touch({ level: 0 }) === 'start');
  two.choose(0);
  two.start();
  two.clear();
  stand(two);
  check('cleared with a level after it: NEXT, Enter, Space and N go on to it, and R goes again', two.onward && two.nextOpen && two.touch('next') === 'onward' && ['Enter', 'Space', 'KeyN'].every((k) => two.key(k) === 'onward') && two.key('KeyR') === 'again');
  check('MENU from the cleared screen goes to the title, the level left chosen', two.menu() && two.state === 'title' && two.chosen === 0);
  const shutNext = createShell('title', 2, 0, [true, false]);
  shutNext.start();
  shutNext.clear();
  stand(shutNext);
  check('cleared with the next level shut: NEXT and Enter do nothing, AGAIN still goes again', shutNext.onward && !shutNext.nextOpen && shutNext.touch('next') === null && shutNext.key('Enter') === null && shutNext.touch('again') === 'again');

  // Open and cleared, from the bests alone: a best clock is a clear, and a clear opens the next.
  const bests = (...times) => times.map((time) => ({ time, gems: 0, blooms: 0, gold: false }));
  const said = (list) => list.map((p) => `${p.cleared ? 'C' : '-'}${p.open ? 'o' : 's'}`).join(' ');
  check('with no record only the first level is open, and none cleared', said(progress(bests(null, null, null))) === '-o -s -s');
  check('a level cleared opens the one after it, and no further', said(progress(bests(80, null, null))) === 'Co -o -s' && said(progress(bests(80, 120, null))) === 'Co Co -o');
  check('a later level cleared by its address opens the next, and leaves the one before it as it was', said(progress(bests(null, 50, null))) === '-o Cs -o');
  check('rubbish for a best is no clear', said(progress([{ time: -1 }, { time: 'x' }, null, undefined])) === '-o -s -s -s' && progress().length === 0);
  const three = createShell('title', 3, 0, [true, false, false]);
  check('a shut level is chosen by a key, and a start asked of it is refused', JSON.stringify(three.key('ArrowRight')) === '{"choose":1}' && three.choose(1) && three.key('Space') === 'shut' && three.key('Enter') === 'shut' && !three.start() && three.state === 'title');
  check('a touch on a shut level is answered so, and on an open one starts it', three.touch({ level: 2 }) === 'shut' && three.touch({ level: 0 }) === 'start' && three.touch('screen') === null);
  three.open = [true, true, false];
  check('once it is open, it starts', three.key('Space') === 'start' && three.start() && three.state === 'playing');
  check('a shell told nothing of which are open has them all open', createShell('title', 3).isOpen(2) && createShell('title', 3).key('Space') === 'start');
  // More levels than a page holds: the grid is paged, showing the page the chosen level is on.
  const eight = createShell('title', 14);
  const tops = [];
  for (let i = 0; i < 14; i++) tops.push(eight.choose(1, true) && eight.top);
  check('fourteen levels: the grid shows the page the chosen one is on, six at a time', tops.join() === '0,0,0,0,0,6,6,6,6,6,6,12,12,0', tops.join());
  check('and is turned a page by the arrows, which do not choose, and stops at its ends', eight.touch({ page: 1 }) === 'pageOn' && eight.touch({ page: -1 }) === 'pageBack' && !eight.page(-1) && eight.page(1) && eight.top === 6 && eight.page(1) && eight.top === 12 && !eight.page(1) && eight.chosen === 0 && eight.page(-1) && eight.top === 6);
  check('the page arrows are the title\'s alone', ((p) => p.start() && p.touch({ page: 1 }) === null)(createShell('title', 14)));
  check('a level chosen at the start is on the page shown', createShell('title', 14, 7).top === 6 && createShell('title', 3, 2).top === 0);
  // The four marks, and what a run added.
  const L1 = { totals: { gems: 16, blooms: 4 }, medals: MEDALS, golden: true };
  const m = (b, l = L1) => marksOf(b, l.totals, l.medals, l.golden);
  check('no record has all four marks still to get', JSON.stringify(m({ time: null, gems: 0, blooms: 0, gold: false })) === '{"gems":false,"blooms":false,"gold":false,"medal":false}');
  check('every gem, every bloom, the golden gem and a gold clock are each a mark got', JSON.stringify(m({ time: 89, gems: 16, blooms: 4, gold: true })) === '{"gems":true,"blooms":true,"gold":true,"medal":true}' && m({ time: 91, gems: 15, blooms: 4, gold: false }).medal === false && m({ time: 91, gems: 15 }).gems === false);
  check('a level with none of a thing has no mark for it to get', JSON.stringify(m({ time: 5, gems: 0, blooms: 0 }, { totals: { gems: 0, blooms: 0 }, medals: [], golden: false })) === '{"gems":null,"blooms":null,"gold":null,"medal":null}');
  check('what a run added is what it got that the best before it had not', JSON.stringify(marksAdded({ gems: true, blooms: false, gold: null, medal: false }, { gems: true, blooms: true, gold: null, medal: false })) === '{"gems":false,"blooms":true,"gold":false,"medal":false}');
}

console.log("-- the shell's two sections: the main run and the bonus levels");
{
  // Seventeen in the main run, three bonus levels; the first of each open, the bonus ones as the title would hand them in.
  const two = (bonus = [true, false, false]) => createShell('title', 17, 4, [...Array(5).fill(true), ...Array(12).fill(false)], false, { levels: 3, chosen: 0, open: bonus });
  const s = two();
  check('a shell begins on the main run, with its own chosen level and page, and a bonus section beside it', s.section === 'main' && s.hasBonus && s.chosen === 4 && s.levels === 17 && s.top === 0 && s.focus === 'grid');
  check('a shell told nothing of a bonus section has none, and no key or touch moves it', ((n) => !n.hasBonus && n.section === 'main' && n.key('ArrowUp') === null && n.switchSection() === false && n.touch({ section: true }) === null && n.chosen === 0)(createShell('title', 3)));
  check('a touch on the section button asks for it, on the title alone', s.touch({ section: true }) === 'section' && ((p) => p.start() && p.touch({ section: true }) === null)(two()));
  check("Up from a level that is not on the grid's top row moves up the grid, and from the top row to the section button", JSON.stringify(s.key('ArrowUp')) === '{"choose":2}' && s.choose(2) && JSON.stringify(s.key('ArrowUp')) === '{"choose":0}' && s.choose(0) && JSON.stringify(s.key('ArrowUp')) === '{"focus":"section"}' && JSON.stringify(s.key('KeyW')) === '{"focus":"section"}' && JSON.stringify(s.pad('up')) === '{"focus":"section"}');
  check("the focus is the shell's to hold, and Enter, Space and the pad's A on the button switch section while an arrow beside it does nothing", s.setFocus('section') && s.focus === 'section' && s.key('Enter') === 'section' && s.key('Space') === 'section' && s.pad('a') === 'section' && s.key('ArrowLeft') === null && s.key('ArrowRight') === null && s.key('KeyA') === null && s.key('ArrowUp') === null && s.pad('left') === null && s.key('KeyB') === null && s.pad('rb') === null);
  check('Down from the button goes back to the grid, with the chosen level where it was', JSON.stringify(s.key('ArrowDown')) === '{"focus":"grid"}' && JSON.stringify(s.pad('down')) === '{"focus":"grid"}' && s.setFocus('grid') && s.chosen === 0 && s.key('Space') === 'start');
  check('a level chosen by a touch or a key takes the focus back to the grid', ((n) => n.setFocus('section') && n.choose(1) && n.focus === 'grid')(two()));
  const b = two();
  b.choose(9);
  check('the main run is on its second page, its tenth level chosen', b.top === 6 && b.chosen === 9);
  check('switching shows the bonus list, its first level open and chosen, its own page', b.switchSection() && b.section === 'bonus' && b.levels === 3 && b.chosen === 0 && b.top === 0 && b.isOpen(0) && !b.isOpen(1) && b.open.join() === 'true,false,false');
  check('on the bonus list the grid is the bonus list, and NEXT goes no further than its last level', b.choose(2) && !b.onward && ((c) => (c.switchSection(), c.choose(2), c.start(), c.clear(), c.tick(2), c.key('Enter') === 'again' && c.touch('next') === null))(two([true, true, true])));
  check('it keeps its own chosen level while the main run keeps its tenth', b.chosen === 2 && b.switchSection() && b.section === 'main' && b.chosen === 9 && b.top === 6 && b.levels === 17);
  check("the main run's locks are what they were: the chosen one is shut, and a level of the bonus list does not open or shut one", !b.isOpen(9) && b.isOpen(4) && b.key('Space') === 'shut');
  b.setOpen('bonus', [true, true, false]);
  check("a section's open list is set on its own, and the other's is not moved", b.open.join().startsWith('true,true,true,true,true,false') && b.switchSection() && b.open.join() === 'true,true,false' && b.switchSection());
  b.open = [...Array(17).fill(true)];
  check("assigning the shell's open list sets the section shown", b.section === 'main' && b.isOpen(16) && b.switchSection() && !b.isOpen(2) && b.switchSection());
  check('MENU from a bonus level goes back to the bonus section as it was left, and from a main one to the main', ((n) => (n.switchSection(), n.choose(1), n.start(), n.pause(), n.menu() && n.section === 'bonus' && n.chosen === 1 && n.state === 'title'))(two([true, true, true])) && ((n) => (n.start(), n.pause(), n.menu() && n.section === 'main' && n.chosen === 4))(two()));
  check('show() puts a section up by name, and refuses one that is not there', ((n) => n.show('bonus') && n.section === 'bonus' && !n.show('bonus') && n.show('main') && !n.show('other') && n.section === 'main')(two()) && !createShell('title', 3).show('bonus'));
  const asked = createShell('title', 17, 0, null, false, { levels: 3, chosen: 0, open: null }, 'bonus');
  check("a shell begun on the bonus section is on it, its chosen level the bonus one and the main run's kept", asked.section === 'bonus' && asked.levels === 3 && asked.switchSection() && asked.levels === 17 && asked.chosen === 0);
  check('starting puts the focus back on the grid', ((n) => (n.setFocus('section'), n.start(), n.focus === 'grid'))(two()));
}

console.log('-- a score is not a clock: the save, the medal by score');
{
  const L = 'cascade';
  const store = fakeStore();
  const fresh = loadSave(L, store);
  check('a level with no record has no score', fresh.best.score === null);
  const first = saveRun(L, fresh, { time: 60, score: 0.62, splits: [10, 60], gems: 1 }, store);
  check('a run with a score keeps it, with its clock', first.best.score === 0.62 && first.best.time === 60 && loadSave(L, store).best.score === 0.62);
  const lower = saveRun(L, first, { time: 30, score: 0.4, splits: [5, 30] }, store);
  check("a lower score changes nothing, whatever its clock: the score, the clock and the splits kept are the better run's", lower.best.score === 0.62 && lower.best.time === 60 && lower.best.splits.join() === '10,60' && loadSave(L, store).best.time === 60);
  const higher = saveRun(L, first, { time: 90, score: 0.7, splits: [15, 90] }, store);
  check('a higher score replaces it, though it is slower', higher.best.score === 0.7 && higher.best.time === 90 && higher.best.splits.join() === '15,90' && loadSave(L, store).best.score === 0.7);
  const tie = saveRun(L, higher, { time: 80, score: 0.7, splits: [14, 80] }, store);
  const slowTie = saveRun(L, tie, { time: 85, score: 0.7, splits: [1, 85] }, store);
  check('on a tie the quicker wins, and a slower tie changes nothing', tie.best.time === 80 && tie.best.splits.join() === '14,80' && slowTie.best.time === 80 && slowTie.best.splits.join() === '14,80');
  check('a score of nought is a score, and is beaten by any more', ((a) => saveRun(L, a, { time: 50, score: 0.01 }, fakeStore()).best.score === 0.01 && a.best.score === 0)(saveRun(L, loadSave(L, fakeStore()), { time: 70, score: 0 }, fakeStore())));
  const plain = saveRun('one', loadSave('one', store), { time: 70, gems: 2 }, store);
  const quick = saveRun('one', plain, { time: 60 }, store);
  check('a run with no score is as it was: the quicker wins, and no score is kept', plain.best.score === null && quick.best.time === 60 && quick.best.score === null && saveRun('one', quick, { time: 65 }, store).best.time === 60);
  const rubbish = ['"0.5"', '-0.1', '1.01', 'null', '[0.5]', '{}', 'true', '1e999'].map((v) => loadSave(L, fakeStore({ [SAVE.key]: `{"v":2,"levels":{"cascade":{"time":50,"score":${v}}}}` })).best);
  check('a score that is not a number from 0 to 1 reads as none, the clock beside it kept', rubbish.every((r) => r.score === null && r.time === 50), rubbish.map((r) => r.score).join());
  const edge = [0, 1, 0.333].map((v) => loadSave(L, fakeStore({ [SAVE.key]: `{"v":2,"levels":{"cascade":{"time":50,"score":${v}}}}` })).best.score);
  check('nought, one and a share between are scores', edge.join() === '0,1,0.333');
  check('a score with no clock is none, as a golden gem with none is not found', loadSave(L, fakeStore({ [SAVE.key]: '{"v":2,"levels":{"cascade":{"score":0.9}}}' })).best.score === null);
  check('a record that says no score reads exactly as it always did, and the shape is still version 2', loadSave('one', fakeStore({ [SAVE.key]: '{"v":2,"levels":{"one":{"time":50,"gems":4}}}' })).best.time === 50 && JSON.parse(store.getItem(SAVE.key)).v === 2);
  // The medal by score, from the level's own list.
  const ladder = [{ name: 'gold', score: 0.9 }, { name: 'silver', score: 0.75 }, { name: 'bronze', score: 0.5 }];
  const by = (v) => shellModule.medalForScore(v, ladder);
  check("a score on a medal's line earns it, a hair under earns the next, and under the last is none", by(0.9) === 'gold' && by(0.8999) === 'silver' && by(0.75) === 'silver' && by(0.5) === 'bronze' && by(0.4999) === null && by(1) === 'gold');
  check('no score, rubbish, or a level with no ladder earns nothing', [null, undefined, NaN, -1, 2, '0.9'].every((v) => by(v) === null) && shellModule.medalForScore(0.9, undefined) === null && shellModule.medalForScore(0.9, [{ name: 'x', score: 'a' }]) === null);
}

console.log('-- the saved record, read as if anyone had written it');
{
  const L = 'one';
  const fresh = loadSave(L, fakeStore());
  check('an empty store is an empty record, with no splits', fresh.best.time === null && fresh.best.gems === 0 && fresh.ghost === null && Array.isArray(fresh.best.splits) && fresh.best.splits.length === 0);

  const v1 = loadSave(L, fakeStore({ [SAVE.old]: JSON.stringify({ time: 123.4, gems: 3, blooms: 2 }) }));
  check('an old v1 record loads, with no splits and no ghost', v1.best.time === 123.4 && v1.best.gems === 3 && v1.best.blooms === 2 && v1.ghost === null && v1.best.splits.length === 0);
  check('the v1 record belongs to the first level only', loadSave('two', fakeStore({ [SAVE.old]: JSON.stringify({ time: 50, gems: 1, blooms: 1 }) })).best.time === null);

  const rec = createRecorder(sizeOf());
  const g = { player: { x: 48, y: 434, facing: 1, thrusting: false } };
  for (let i = 0; i < 600; i++) {
    g.player.x = 48 + i * 0.5;
    rec.sample(g);
  }
  const run = { time: 10, gems: 4, blooms: 1, splits: [2, 4, null, null, 10], ghost: rec.finish() };
  const store = fakeStore();
  const saved = saveRun(L, fresh, run, store);
  const back = loadSave(L, store);
  check('a run is saved and read back whole', back.best.time === 10 && back.best.gems === 4 && back.best.splits.join() === '2,4,,,10' && back.ghost?.data === run.ghost.data, store.getItem(SAVE.key)?.slice(0, 90));
  check('the new record is under a new key, and the old one is left alone', store.data.has(SAVE.key) && !store.data.has(SAVE.old) && SAVE.key !== SAVE.old);

  const slower = saveRun(L, saved, { time: 12, gems: 7, blooms: 0, splits: [1, 1, 1, 1, 12], ghost: rec.finish() }, store);
  check('a slower run keeps the quicker clock, splits and ghost, and raises the most gems', slower.best.time === 10 && slower.best.gems === 7 && slower.best.blooms === 1 && slower.best.splits.join() === '2,4,,,10');

  saveRun('two', loadSave('two', store), { time: 30, gems: 1, blooms: 1, splits: [null, null, null, null, 30], ghost: null }, store);
  check("a second level's best sits beside the first's in the same record", loadSave('two', store).best.time === 30 && loadSave(L, store).best.time === 10 && Object.keys(readRecord(store).levels).join() === 'one,two');

  const junk = [
    'not json',
    '[]',
    'null',
    '42',
    JSON.stringify({ v: 3, levels: { one: { time: 5 } } }),
    JSON.stringify({ v: 2, levels: [] }),
    JSON.stringify({ v: 2, levels: { one: { time: -5, gems: -1, blooms: 1.5 } } }),
    JSON.stringify({ v: 2, levels: { one: { time: 'NaN', gems: '9' } } }),
    JSON.stringify({ v: 2, levels: { one: { time: 1e9 } } }),
    JSON.stringify({ v: 2, levels: { one: { time: 50, ghost: { every: 6, data: '%%%%' } } } }),
    JSON.stringify({ v: 2, levels: { one: { time: 50, ghost: { every: 6, data: 'A'.repeat(GHOST.most * 4 + 4) } } } }),
    JSON.stringify({ v: 2, levels: { one: { time: 50, splits: new Array(100000).fill(1) } } }),
    'x'.repeat(SAVE.most + 1),
    JSON.stringify({ v: 2, levels: { one: { time: 50, splits: new Array(SAVE.splits + 1).fill(1) } } }),
    JSON.stringify({ v: 2, levels: { one: { time: 50, splits: 'rubbish' } } }),
    JSON.stringify({ v: 2, levels: { one: { time: 50, splits: [1, 'two', -3, null, 1e9, { t: 1 }, 7] } } }),
  ];
  const results = junk.map((raw) => {
    try {
      const s = loadSave(L, fakeStore({ [SAVE.key]: raw }));
      return { time: s.best.time, gems: s.best.gems, blooms: s.best.blooms, ghost: s.ghost, splits: s.best.splits.length, list: s.best.splits };
    } catch (err) {
      return { threw: err.message };
    }
  });
  check('rubbish never throws', results.every((r) => !r.threw), results.filter((r) => r.threw).map((r) => r.threw).join());
  check('rubbish never gives a negative, huge or wrong-typed number', results.every((r) => (r.time === null || (r.time > 0 && r.time < SAVE.longest)) && Number.isInteger(r.gems) && r.gems >= 0 && Number.isInteger(r.blooms)));
  check('a wrong ghost or wrong splits are refused, and the sound clock beside them kept', results[9].time === 50 && results[9].ghost === null && results[10].ghost === null && results[11].splits === 0 && results[11].time === 50);
  check(`splits longer than ${SAVE.splits}, or not a list, are none at all, the clock kept`, results[13].splits === 0 && results[14].splits === 0 && results[13].time === 50 && results[14].time === 50, `${results[13].splits} and ${results[14].splits}`);
  check('each split is a clock or null, whatever was written in its place', results[15].list.join() === '1,,,,,,7' && results[15].list.length === 7, JSON.stringify(results[15].list));
  check('a negative clock, a clock of a billion seconds and a string are each no clock', results[6].time === null && results[7].time === null && results[8].time === null && results[7].gems === 0);
  check('a record too long to be ours is not even parsed', results[12].time === null);

  // The golden gem, found or not: a field added to v2 with a default, so every record written
  // before it still loads whole, and once found it stays found, as the most gems are kept.
  check('an empty store, an old v1 record and a v2 record from before the field have no golden gem', fresh.best.gold === false && v1.best.gold === false && back.best.gold === false);
  const before = loadSave(L, fakeStore({ [SAVE.key]: JSON.stringify({ v: 2, levels: { one: { time: 50, gems: 4, blooms: 1, splits: [1, 2, 3, 4, 50], ghost: null } } }) }));
  check('a record written before the field loads whole', before.best.time === 50 && before.best.gems === 4 && before.best.splits.join() === '1,2,3,4,50' && before.best.gold === false);
  // Any length from none to SAVE.splits is a level's own splits, and is kept as it was.
  const lengths = [0, 1, 3, 5, SAVE.splits].map((n) => {
    const list = Array.from({ length: n }, (_, i) => i + 1);
    const store = fakeStore({ [SAVE.key]: JSON.stringify({ v: 2, levels: { one: { time: 50, splits: list } } }) });
    const read = loadSave(L, store).best.splits;
    const kept = saveRun(L, loadSave(L, fakeStore()), { time: 40, splits: list }, store);
    return read.join() === list.join() && read.length === n && kept.best.splits.length === n && loadSave(L, store).best.splits.join() === list.join();
  });
  check(`splits of any length from none to ${SAVE.splits} are read, saved and read back whole`, lengths.every(Boolean), lengths.join());
  const goldStore = fakeStore();
  const found = saveRun(L, fresh, { ...run, gold: true }, goldStore);
  const later = saveRun(L, found, { ...run, time: 9, gold: false }, goldStore);
  check('a run that found the golden gem is saved as found, and a later run without it keeps it found', found.best.gold === true && loadSave(L, goldStore).best.gold === true && later.best.gold === true && later.best.time === 9);
  check('a run without it saves it as not found', saveRun(L, fresh, run, fakeStore()).best.gold === false);
  const goldJunk = ['"yes"', '1', '{}', '[true]', 'null'].map((v) => loadSave(L, fakeStore({ [SAVE.key]: `{"v":2,"levels":{"one":{"time":50,"gold":${v}}}}` })).best);
  check('anything but true is not found, and the clock beside it is kept', goldJunk.every((b) => b.gold === false && b.time === 50));
  check('a golden gem with no clock is not found', loadSave(L, fakeStore({ [SAVE.key]: '{"v":2,"levels":{"one":{"gold":true}}}' })).best.gold === false);

  const full = fakeStore();
  full.full = true;
  const kept = saveRun(L, fresh, run, full);
  check('a store too full for the ghost keeps the record without it', kept.best.time === 10 && loadSave(L, full).best.time === 10 && loadSave(L, full).ghost === null);
  const refused = { getItem: () => null, setItem: () => { throw new Error('SecurityError'); } };
  check('a forbidden store loses the record and nothing else', saveRun(L, fresh, run, refused).best.time === 10 && loadSave(L, null).best.time === null);
}

console.log('-- the ghost, recorded and replayed in Node');
{
  const rec = createRecorder(sizeOf());
  const g = { player: { x: 0, y: 0, facing: 1, thrusting: false } };
  const path = [];
  const steps = 60 / T.step;
  for (let i = 1; i <= steps; i++) {
    const t = i * T.step;
    g.player.x = 40 + 30 * t - 0.25 * t * t;
    g.player.y = 300 + 40 * Math.sin(t * 1.3);
    g.player.facing = Math.sin(t) > 0 ? 1 : -1;
    g.player.thrusting = Math.cos(t * 2) > 0;
    rec.sample(g);
    path.push({ t, x: g.player.x, y: g.player.y });
  }
  const record = rec.finish();
  const bytes = JSON.stringify(record).length;
  check('a minute of run is stored small', bytes < 2500, `${bytes} bytes for a minute, ${rec.samples} samples`);
  const ghost = createGhost(record, sizeOf());
  let worst = 0;
  for (const p of path) {
    const at = ghost.at(p.t);
    if (p.t <= ghost.length + 1e-9) worst = Math.max(worst, at ? Math.hypot(at.x - p.x, at.y - p.y) : Infinity);
  }
  check('the ghost replays the path it was given to within a pixel', worst <= 1, `${worst.toFixed(2)} px at worst over ${path.length} steps`);
  check('the ghost is gone once its run is over, and is where it started before it began', ghost.at(path.at(-1).t + 1) === null && Math.abs(ghost.at(0)?.x - path[0].x) <= 1);
  check("the ghost lasts to the run's very last step, after its last sample", (steps - 1) % GHOST.every !== 0 && !!ghost.at(path.at(-1).t));
  check('the same record walks the same path twice', JSON.stringify(createGhost(record, sizeOf()).at(17.3)) === JSON.stringify(createGhost(record, sizeOf()).at(17.3)));
  check('a record that is not one is no ghost', [null, 5, { every: 0, data: 'AAAA' }, { every: 6, data: 'AAA' }, { every: 6, data: 'AA!A' }, { every: 6, data: '////' }].every((r) => cleanGhost(r, sizeOf()) === null && createGhost(r, sizeOf()) === null));

  // The down burn is recorded and shown as the jet is: lit where it was lit, at the far right of the
  // widest level too. And a record saved before there was a down burn loads as it did, never lit.
  const burner = createRecorder(sizeOf());
  const b = { player: { x: 1440, y: 300, facing: -1, thrusting: false, burning: false } };
  const lit = [];
  for (let i = 1; i <= 600; i++) {
    b.player.burning = Math.floor(i / 90) % 2 === 1;
    b.player.thrusting = Math.floor(i / 140) % 3 === 2;
    b.player.y = 300 + (i % 50);
    burner.sample(b);
    if ((i - 1) % GHOST.every === 0) lit.push({ t: i * T.step, burning: b.player.burning && !b.player.thrusting, thrusting: b.player.thrusting, y: b.player.y });
  }
  const burnt = createGhost(burner.finish(), sizeOf());
  const wrongBurn = lit.filter((s) => burnt?.at(s.t)?.burning !== s.burning || burnt.at(s.t).thrusting !== s.thrusting || Math.abs(burnt.at(s.t).x - 1440) > 0.5);
  check('the down burn is recorded and replayed where it was lit, apart from the jet, at the far edge of the level', !!burnt && lit.some((s) => s.burning) && wrongBurn.length === 0, `${lit.filter((s) => s.burning).length} of ${lit.length} samples burning, ${wrongBurn.length} wrong`);
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  // As a sample was written before there was a down burn: x in the twelve bits over y, the facing
  // and the jet, and nothing more.
  const before = (x, y, left, jet) => {
    const bits = (x << 12) | (y << 2) | (left ? 2 : 0) | (jet ? 1 : 0);
    return ABC[(bits >> 18) & 63] + ABC[(bits >> 12) & 63] + ABC[(bits >> 6) & 63] + ABC[bits & 63];
  };
  const old = { every: 6, data: before(40, 300, false, true) + before(700, 120, true, false) + before(1440, 498, false, true) };
  const back = createGhost(old, sizeOf());
  const read = [T.step, 7 * T.step, 13 * T.step].map((t) => back?.at(t) && { ...back.at(t) });
  check(
    'a ghost saved before there was a down burn loads, every place and jet as it was, the burn never lit',
    !!back && read.every((a) => a && !a.burning) && read.map((a) => `${Math.round(a.x)},${Math.round(a.y)},${a.facing},${a.thrusting}`).join(' ') === '40,300,1,true 700,120,-1,false 1440,498,1,true',
    read.map((a) => a && `${Math.round(a.x)},${Math.round(a.y)},${a.facing},${a.thrusting},${a.burning}`).join(' '),
  );
}

console.log('-- the governor, handed frame times');
{
  // A machine whose frames cost this many milliseconds at each quality.
  const run = (gov, cost, seconds, every) => {
    let t = 0;
    while (t < seconds * 1000) {
      const ms = typeof cost === 'function' ? cost(gov.quality, t) : cost[gov.quality];
      gov.feed(ms);
      t += ms;
      every?.(t, gov.quality);
    }
  };
  {
    const gov = createGovernor();
    let first = null;
    run(gov, [15, 30, 45], 8, (t, q) => first === null && q < 2 && (first = t));
    check('slow frames turn the quality down, and not at once', first !== null && first > 1500 && first < 5000, `first step down after ${(first / 1000).toFixed(1)}s`);
    check('and down again to the cheapest when that is not enough', gov.quality === 0);
    let up = null;
    const at0 = gov.changes;
    run(gov, [10, 10, 10], 120, (t, q) => up === null && q > 0 && (up = t));
    check('fast frames turn it back up, slowly', up !== null && up > 15000 && up < 30000 && gov.quality === 2, `first step up after ${(up / 1000).toFixed(1)}s, ${gov.changes - at0} changes`);
  }
  {
    // Cheap enough at 0 to try 1 again now and then, and too dear at 1 to stay there.
    const gov = createGovernor();
    const when = [];
    let was = gov.quality;
    run(gov, [15, 30, 45], 300, (t, q) => q !== was && (when.push(Math.round(t / 1000)), (was = q)));
    const later = when.filter((t) => t > 60).length;
    const gaps = when.slice(2).map((t, i, a) => (i % 2 ? null : (a[i + 2] ?? Infinity) - t)).filter((g) => g !== null);
    check('a machine on the edge of a tier tries the dearer one ever more rarely', later <= 4 && gaps.every((g, i) => i === 0 || g > gaps[i - 1]), `changes at ${when.join(', ')} s`);
  }
  {
    // A screen that only shows 30 frames a second is slow at every tier: stepping down buys nothing.
    const gov = createGovernor();
    run(gov, [33.3, 33.3, 33.3], 300);
    check('a pace the quality cannot change is learnt and left at the top', gov.quality === 2 && gov.changes <= 2, `${gov.changes} changes, pace ${gov.pace.toFixed(1)}ms`);
  }
  {
    const gov = createGovernor();
    run(gov, (q, t) => (Math.floor(t / 16.7) % 40 === 0 ? 120 : 16.7), 30);
    for (let i = 0; i < 20; i++) gov.feed(5000);
    check('hitches and a hidden tab are not counted as slow', gov.quality === 2 && gov.changes === 0, `${gov.changes} changes`);
  }
  check('the governor reads no clock of its own', !/performance|Date\.now|requestAnimationFrame/.test(createGovernor.toString()), `windows of ${GOVERNOR.windowMs}ms`);
}

console.log('-- in the page, in mode dry');
const desk = await open({ mode: 'dry', title: true, governor: true });
{
  const { page, read } = desk;
  const shell = () => read(() => sluice.shell.state);
  const time = () => read(() => sluice.game.time);
  // Waits for the shell's own clock, which runs on the game's fixed steps in every state.
  const waitShell = async (seconds) => {
    const until = (await read(() => sluice.shell.clock)) + seconds;
    while ((await read(() => sluice.shell.clock)) < until) await page.waitForTimeout(100);
  };
  const lit = (x0, y0, x1, y1) =>
    read(
      ([x0, y0, x1, y1]) => {
        const d = document.getElementById('hud').getContext('2d').getImageData(x0, y0, x1 - x0, y1 - y0).data;
        let n = 0;
        for (let i = 3; i < d.length; i += 4) n += d[i] > 0 ? 1 : 0;
        return n;
      },
      [x0, y0, x1, y1],
    );

  await waitShell(1);
  check('the title shows first, its name drawn on the readouts', (await shell()) === 'title' && (await lit(140, 30, 340, 90)) > 2000, `${await lit(140, 30, 340, 90)} lit pixels where the name is`);
  check("the game's clock does not move on the title", (await time()) === 0);
  // The wall lanterns flicker on the title, where the game's clock stands still: the picture has
  // a clock of its own. The flame is a white stroke in the lantern, a row higher or lower as it
  // flickers; it is found on the screen behind the liquid, wherever the title's slow drift has
  // put it, by how far it stands above the lantern's slate foot, a row of five.
  const flame = () =>
    read(async () => {
      const { C } = await import('/src/palette.js');
      const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join();
      const cam = sluice.camera.view();
      const lamps = sluice.game.parts.filter((p) => p.kind === 'lamp').map((l) => ({ x: Math.round(l.x - cam.x), y: Math.round(l.y - cam.y) }));
      const l = lamps.find((l) => l.x > 20 && l.y > 20 && l.x < 460 && l.y < 250);
      if (!l) return null;
      const [x0, y0, w, h] = [l.x - 12, l.y - 12, 24, 24];
      const d = document.getElementById('back').getContext('2d').getImageData(x0, y0, w, h).data;
      const at = (want) => {
        const out = [];
        for (let i = 0; i < w * h; i++) if (`${d[i * 4]},${d[i * 4 + 1]},${d[i * 4 + 2]}` === want) out.push({ x: i % w, y: Math.floor(i / w) });
        return out;
      };
      const slate = new Set(at(rgb(C.slate)).map((p) => `${p.x},${p.y}`));
      const white = at(rgb(C.white));
      const above = (f) => white.filter((p) => p.x === f.x && f.y - p.y >= 1 && f.y - p.y <= 3).map((p) => f.y - p.y);
      const foot = at(rgb(C.slate)).find((f) => [-2, -1, 1, 2].every((dx) => slate.has(`${f.x + dx},${f.y}`)) && above(f).length);
      return foot ? Math.max(...above(foot)) : null;
    });
  const flames = new Set();
  for (let i = 0; i < 24; i++) {
    flames.add(await flame());
    await page.waitForTimeout(60);
  }
  check('the lanterns flicker on the title, where the game stands still', flames.size >= 2 && !flames.has(null) && (await time()) === 0 && (await shell()) === 'title', [...flames].join(' and '));
  if (shots) await desk.shot(`${shots}/title-960.png`);

  await page.keyboard.press('Space');
  check('Space on the title starts play', (await shell()) === 'playing');
  await desk.waitGame(0.5);
  check("the game's clock moves while playing", (await time()) >= 0.5);

  await page.keyboard.press('KeyP');
  const pausedAt = await time();
  await waitShell(1);
  check("P pauses, and the game's clock does not move while paused", (await shell()) === 'paused' && (await time()) === pausedAt, `${pausedAt.toFixed(3)}s then ${(await time()).toFixed(3)}s`);
  if (shots) await desk.shot(`${shots}/pause-960.png`);
  await page.keyboard.press('ArrowLeft');
  check('an arrow does not go on from the pause', (await shell()) === 'paused');
  await page.keyboard.press('Escape');
  check('Escape goes on', (await shell()) === 'playing');
  await page.keyboard.press('Escape');
  check('Escape pauses too', (await shell()) === 'paused');
  await page.keyboard.press('KeyR');
  check('R on the pause screen starts the run again', (await shell()) === 'playing' && (await time()) < 0.2);

  await read(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  check('hiding the tab pauses', (await shell()) === 'paused');
  await read(() => {
    delete document.hidden;
    delete document.visibilityState;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  check('and coming back leaves it paused for the player to go on', (await shell()) === 'paused');
  await page.keyboard.press('Escape');

  // A run: walk right along the ledge the start is on, then step into the exit. The path is read as it goes, each
  // reading the game's clock and the player's place from the same step.
  const level = await read(() => ({ exit: sluice.game.parts.find((p) => p.kind === 'exit') }));
  await page.keyboard.press('KeyR');
  await page.keyboard.down('ArrowRight');
  const path = [];
  while ((await time()) < 0.6) {
    path.push(await read(() => ({ t: sluice.game.time, x: sluice.game.player.x, y: sluice.game.player.y })));
    await page.waitForTimeout(60);
  }
  await page.keyboard.up('ArrowRight');
  await desk.waitGame(0.6);
  path.push(await read(() => ({ t: sluice.game.time, x: sluice.game.player.x, y: sluice.game.player.y })));
  await desk.teleport(level.exit.x + 4, level.exit.y + 10);
  await desk.waitFor(() => sluice.shell.state === 'cleared', 2);
  const won = await read(() => ({ at: sluice.game.wonAt, save: sluice.save, raw: localStorage.getItem('sluice.save.v2') }));
  check('reaching the exit clears the level', (await shell()) === 'cleared');
  check('the run is saved as the best, with its splits and its ghost', near(won.save.best.time, won.at) && won.save.best.splits[4] === won.at && won.save.ghost?.data.length > 0, `${won.at.toFixed(2)}s, ${won.save.ghost?.data.length} characters of ghost`);
  check('the record is the new shape under the new key', JSON.parse(won.raw)?.v === 2 && !!JSON.parse(won.raw).levels?.one);
  check('the best is still read at sluice.best, as the tools expect', (await read(() => sluice.best.time)) === won.at);
  await page.keyboard.press('Space');
  check('a key is refused while the cleared screen has only just come up', (await shell()) === 'cleared');
  await waitShell(SHELL.clearedHold + 0.6);
  if (shots) await desk.shot(`${shots}/cleared-960.png`);
  await page.keyboard.press('KeyR');
  check('then R goes again', (await shell()) === 'playing' && (await time()) < 0.3);

  const replay = await read((path) => path.map((p) => ({ ...p, ghost: sluice.ghost?.at(p.t) && { ...sluice.ghost.at(p.t) } })), path);
  const off = replay.map((p) => (p.ghost ? Math.hypot(p.ghost.x - p.x, p.ghost.y - p.y) : Infinity));
  check("the next run has a ghost, and it replays the same path", Math.max(...off) <= 2, `${replay.length} places, ${Math.max(...off).toFixed(2)} px apart at worst; ${JSON.stringify(replay.filter((p, i) => off[i] > 2).slice(0, 3))}`);
  // It is looked at before the moment its run was put into the exit.
  await desk.waitGame(0.9);
  const race = await read(() => ({ ghost: sluice.ghost.at(sluice.game.time).x, player: sluice.game.player.x, drawn: sluice.ghostDrawn }));
  check('standing still, the ghost walks on ahead and is drawn', race.ghost > race.player + 40 && race.drawn, `ghost at ${race.ghost.toFixed(0)}, player at ${race.player.toFixed(0)}`);
  if (shots) await desk.shot(`${shots}/ghost-960.png`);

  const calls = await read(async () => {
    const calls = [];
    navigator.vibrate = (p) => calls.push(p) || true;
    const gem = sluice.game.parts.find((s) => s.kind === 'gem' && !s.taken);
    sluice.teleport(gem.x - 5, gem.y - 7);
    await new Promise((r) => setTimeout(r, 400));
    return calls;
  });
  check('a gem gives a short buzz where a phone can', calls.some((p) => JSON.stringify(p) === JSON.stringify(EFFECTS.gem.buzz.gem)), JSON.stringify(calls));

  const before = await read(() => ({ time: sluice.save.best.time, data: sluice.save.ghost?.data }));
  await page.reload();
  await page.waitForFunction(() => window.sluice);
  const after = await read(() => ({ time: sluice.save.best.time, data: sluice.save.ghost?.data, state: sluice.shell.state, ghost: !!sluice.ghost }));
  check('the best run and its ghost survive a reload', after.time === before.time && after.data === before.data && after.ghost, `${after.time}`);
  check('a reload opens on the title again', after.state === 'title');

  const loadWith = async (entries) => {
    await read((entries) => {
      localStorage.clear();
      for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v);
    }, entries);
    await page.reload();
    await page.waitForFunction(() => window.sluice);
    return read(() => ({ best: sluice.save.best, ghost: sluice.ghost, state: sluice.shell.state }));
  };
  const v1 = await loadWith({ 'sluice.best.v1': JSON.stringify({ time: 123.4, gems: 3, blooms: 2 }) });
  check('an old v1 record loads into the page', v1.best.time === 123.4 && v1.best.gems === 3 && v1.best.blooms === 2 && !v1.ghost);
  const errorsBefore = desk.errors.length;
  const junk = await loadWith({ 'sluice.save.v2': '{"v":2,"levels":{"one":{"time":-1,"gems":"lots","ghost":{"every":6,"data":"!!!!"}}}}', 'sluice.best.v1': '[1,2,3' });
  check('rubbish in storage is ignored and the page still opens', junk.best.time === null && junk.best.gems === 0 && !junk.ghost && junk.state === 'title' && desk.errors.length === errorsBefore, desk.errors.slice(errorsBefore).join(' | '));

  const golden = await loadWith({ 'sluice.save.v2': '{"v":2,"levels":{"one":{"time":99,"gems":16,"blooms":4,"gold":true}}}' });
  check('a record with the golden gem found loads into the page', golden.best.gold === true && golden.best.time === 99);

  const live = await read(async () => {
    const was = sluice.quality;
    for (let i = 0; i < 300; i++) sluice.governor.feed(sluice.governor.quality === 2 ? 60 : 12);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return { was, now: sluice.quality, pinned: sluice.governor.pinned };
  });
  check('the live governor turns the quality the post pass is given down', !live.pinned && live.was === 2 && live.now < 2, `${live.was} then ${live.now}`);
  check('the page raised no errors', desk.errors.length === 0, desk.errors.join(' | '));
}
await desk.close();

console.log('-- the loading picture');
{
  // The picture's own state, written down in the page each frame from the page's first moment (an
  // init script, so a reload is watched from its start): what the rule says, whether the element is
  // on the page, the opacity it was given, and the shell's state, at the frame's wall time.
  const SAMPLER = () => {
    window.__log = [];
    let first = true;
    const tick = () => {
      const l = window.sluice?.loading;
      // At the first moment window.sluice is there: how much the readouts have drawn.
      let lit = null;
      if (l && first) {
        first = false;
        const d = document.getElementById('hud').getContext('2d').getImageData(0, 0, 480, 270).data;
        lit = 0;
        for (let i = 3; i < d.length; i += 4) lit += d[i] > 0 ? 1 : 0;
      }
      const el = document.getElementById('loading');
      window.__log.push({ lit, t: performance.now(), state: l?.state ?? null, opacity: l?.opacity ?? null, there: !!el, css: el ? el.style.opacity : null, shell: window.sluice?.shell.state ?? null });
      if (l?.state !== 'gone') requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const motionIs = (word) => ({ content: `localStorage.setItem('sluice.settings.v1', ${JSON.stringify(JSON.stringify({ v: 1, motion: word }))})` });
  // Waits on the shell's own clock, which runs on the game's fixed steps in every state.
  const waitShell = async (tool, seconds) => {
    const until = (await tool.read(() => sluice.shell.clock)) + seconds;
    while ((await tool.read(() => sluice.shell.clock)) < until) await tool.page.waitForTimeout(50);
  };
  // The page opened again with the sampler running from its start (and `before`, run first), then
  // watched until the picture is gone, paced on the shell's clock. Gives back the log.
  const watched = async (tool, before, from = null) => {
    if (before) await tool.page.addInitScript(before);
    await tool.page.addInitScript(SAMPLER);
    if (from) await tool.page.goto(from);
    else await tool.page.reload();
    await tool.page.waitForFunction(() => window.sluice, null, { timeout: 60000 });
    for (let i = 0; i < 80 && (await tool.read(() => window.__log.at(-1)?.state)) !== 'gone'; i++) await waitShell(tool, 0.1);
    return tool.read(() => window.__log);
  };
  const named = (log, state) => log.filter((e) => e.state === state);
  const span = (log) => {
    const [first] = named(log, 'going');
    const [end] = named(log, 'gone');
    return first && end ? end.t - first.t : null;
  };
  const frameBox = () => {
    const [img, frame] = ['loading', 'frame'].map((id) => document.getElementById(id));
    const [a, f] = [img.getBoundingClientRect(), frame.getBoundingClientRect()];
    return { img: [a.x, a.y, a.width, a.height], frame: [f.x, f.y, f.width, f.height] };
  };
  const same = (b) => b.img.every((v, i) => Math.abs(v - b.frame[i]) < 0.01);

  // Criterion 1, with the hold long so that there is time to look: the picture is the frame's, to
  // the pixel, 1672 wide as the file is, served as image/webp, kept smooth, and under a message.
  const a = await open({ mode: 'dry', title: true, governor: true, loading: true, query: 'hold=8' });
  {
    const { page, read } = a;
    await waitShell(a, 0.5);
    const box = await read(frameBox);
    check("the picture's box is the frame's box to the pixel at 960 by 540", same(box), `${box.img.map((v) => v.toFixed(2))} and ${box.frame.map((v) => v.toFixed(2))}`);
    const img = await read(() => {
      const el = document.getElementById('loading');
      return { w: el.naturalWidth, h: el.naturalHeight, src: el.getAttribute('src'), alt: el.getAttribute('alt'), fit: getComputedStyle(el).objectFit, rendering: getComputedStyle(el).imageRendering, events: getComputedStyle(el).pointerEvents, before: el.previousElementSibling?.id, after: el.nextElementSibling?.id, parent: el.parentElement.id };
    });
    check('it is the user\'s file as it is, 1672 by 941, at a relative address, covering the frame', img.w === 1672 && img.h === 941 && img.src === 'art/title.webp' && img.alt === '' && img.fit === 'cover' && img.events === 'none', JSON.stringify(img));
    check('it is not drawn pixelated, as the game\'s canvases are', img.rendering !== 'pixelated' && img.rendering !== 'crisp-edges', img.rendering);
    check('it sits in the frame after the comic canvas (which follows the screen) and before the message', img.parent === 'frame' && img.before === 'comic' && img.after === 'msg', `${img.before}, loading, ${img.after}`);
    const type = await read(async () => (await fetch('art/title.webp')).headers.get('content-type'));
    check('it is served as image/webp', type === 'image/webp', type);
    const over = await read(() => {
      const msg = document.getElementById('msg');
      msg.hidden = false;
      const r = document.getElementById('frame').getBoundingClientRect();
      const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.id;
      msg.hidden = true;
      return top;
    });
    check('a message shown in the frame is over it', over === 'msg', over);
    const now = await read(() => ({ ...sluice.loading, shell: sluice.shell.state, css: document.getElementById('loading').style.opacity }));
    check('with the title drawn behind it, it is up at full opacity and the title is not started', now.state === 'up' && now.opacity === 1 && now.shell === 'title' && now.hold === 8 && now.fade === 0.4, JSON.stringify(now));
    // Criterion 3: a real key, while it is up and the game is ready, reaches nothing but the picture,
    // which begins to go at once.
    await page.keyboard.press('Space');
    await page.waitForFunction(() => sluice.loading.state !== 'up', null, { timeout: 5000 }).catch(() => {});
    const after = await read(() => ({ shell: sluice.shell.state, time: sluice.game.time, state: sluice.loading.state }));
    check('a key while it is up does not reach the shell, and begins the fade at once', after.shell === 'title' && after.time === 0 && after.state !== 'up', JSON.stringify(after));
    await page.waitForFunction(() => sluice.loading.state === 'gone', null, { timeout: 10000 });
    check('and the picture is gone from the page after it', (await read(() => document.getElementById('loading'))) === null);
    await page.keyboard.press('Space');
    check('a key after that starts the level as before', (await read(() => sluice.shell.state)) === 'playing');
    check('no errors', a.errors.length === 0, a.errors.join(' | '));
  }
  await a.close();

  // On a desk the frame grows with the window, and only by whole multiples of the game's own 480 by 270, so that every pixel of
  // the game is as many of the screen's as the one beside it: 960 wide, then 1,440, then 1,920. Under 960 it fits the window as
  // it always did. The widths here are worked out by hand, not from the page's rule, and a click is found on the button under it
  // at a size the frame has grown to.
  {
    const d = await open({ mode: 'dry', title: true });
    const boxAt = async (width, height) => {
      await d.page.setViewportSize({ width, height });
      return d.read(() => {
        const frame = document.getElementById('frame');
        const [f, c] = [frame, [...frame.querySelectorAll('canvas')].find((el) => !el.hidden)].map((el) => el.getBoundingClientRect());
        return { frame: [f.x, f.y, f.width, f.height], layer: [c.x, c.y, c.width, c.height], view: [innerWidth, innerHeight] };
      });
    };
    const GROWN = [
      [960, 540, 960, 'twice'],
      [800, 600, 800, 'the window, being under 960'],
      [1300, 700, 960, 'twice'],
      [1500, 900, 1440, 'three times'],
      [1920, 1080, 1920, 'four times'],
      [2000, 1000, 1440, 'three times'],
      [2560, 1440, 2400, 'five times'],
    ];
    for (const [vw, vh, w, times] of GROWN) {
      const box = await boxAt(vw, vh);
      const want = [(vw - w) / 2, (vh - (w * 9) / 16) / 2, w, (w * 9) / 16];
      const held = box.view[0] === vw && box.view[1] === vh && want.every((v, i) => Math.abs(v - box.frame[i]) < 0.01 && Math.abs(v - box.layer[i]) < 0.01);
      check(`a desk's window of ${vw} by ${vh}: the frame is ${w} by ${(w * 9) / 16} in the middle of it (${times}), and the picture fills it`, held, `frame ${box.frame.map((v) => v.toFixed(2))}, picture ${box.layer.map((v) => v.toFixed(2))}`);
    }
    const at = await boxAt(1500, 900);
    const [first] = await d.read(() => sluice.title.targets.filter((t) => Number.isInteger(t.on?.level)));
    await d.page.mouse.click(at.frame[0] + ((first.x + first.w / 2) / 480) * at.frame[2], at.frame[1] + ((first.y + first.h / 2) / 270) * at.frame[3]);
    await d.page.waitForFunction(() => sluice.shell.state === 'playing', null, { timeout: 5000 }).catch(() => {});
    const state = await d.read(() => sluice.shell.state);
    check("at 1,440 wide a click on the title's first level starts it", at.frame[2] === 1440 && state === 'playing', `the frame ${at.frame[2]} wide, ${state}`);
    check('no errors at any of those sizes', d.errors.length === 0, d.errors.join(' | '));
    await d.close();
  }

  // A browser that does not know `dvh` (Chrome before 108, Safari before 15.4) drops a whole declaration that says it, so each
  // one in index.html has the same property said before it in `vh`, which is the same height on a desk. Held twice: by the text,
  // for every such declaration, the phone's and fullscreen's too, which a desk's page cannot reach; and by a page served
  // index.html with `dvh` made a unit no browser knows, whose frame must be the size it is above up to 960, and 960 past it: the
  // grown frame says dvh too, and no browser has round() without dvh (Chrome had dvh at 108 and round() at 125), so it is the frame as it was.
  {
    const lines = readFileSync(new URL('../index.html', import.meta.url), 'utf8').split('\n');
    const propOf = (l) => l.trim().split(':')[0];
    const said = lines.map((l, i) => i).filter((i) => /^[a-z-]+\s*:.*\bdvh\b|^[a-z-]+\s*:.*\ddvh\b/.test(lines[i].trim()));
    // The declarations of the same property just before it (a plain width, then one with round()) are its run: one of them is in vh.
    const bare = said.filter((i) => {
      let j = i - 1;
      while (j >= 0 && propOf(lines[j]) === propOf(lines[i])) {
        if (/\dvh\b/.test(lines[j]) && !/dvh/.test(lines[j])) return false;
        j -= 1;
      }
      return true;
    }).map((i) => i + 1);
    check("index.html: every declaration that says dvh has the same property said before it in vh, for a browser that drops it", said.length >= 5 && bare.length === 0, `${said.length} say dvh; with none before: ${bare.map((l) => `line ${l}`).join(', ') || 'none'}`);

    const n = await open({ mode: 'dry', title: true });
    await n.page.route(
      (url) => url.href.split(/[?#]/)[0] === n.origin || url.href.split(/[?#]/)[0] === `${n.origin}index.html`,
      async (route) => {
        const was = await route.fetch();
        route.fulfill({ response: was, body: (await was.text()).replace(/dvh/g, 'zvh') });
      },
    );
    await n.page.reload();
    await n.page.waitForFunction(() => window.sluice, null, { timeout: 20000 });
    const unknown = await n.read(() => CSS.supports('width', '1zvh'));
    for (const [vw, vh, w] of [[800, 600, 800], [1300, 700, 960], [1500, 900, 960]]) {
      await n.page.setViewportSize({ width: vw, height: vh });
      const f = await n.read(() => { const r = document.getElementById('frame').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
      const want = [(vw - w) / 2, (vh - (w * 9) / 16) / 2, w, (w * 9) / 16];
      check(`with no dvh, a desk's window of ${vw} by ${vh}: the frame is ${w} by ${(w * 9) / 16} in the middle of it`, !unknown && want.every((v, i) => Math.abs(v - f[i]) < 0.01), `frame ${f.map((v) => v.toFixed(2))}`);
    }
    check('and no errors there', n.errors.length === 0, n.errors.join(' | '));
    await n.close();
  }

  // Criterion 3 again, with a click, which a level's line on the title would take as a start.
  {
    const c = await open({ mode: 'dry', title: true, governor: true, loading: true, query: 'hold=8' });
    await waitShell(c, 0.5);
    const frame = await c.read(() => { const r = document.getElementById('frame').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
    const targets = await c.read(() => sluice.title.targets.filter((t) => Number.isInteger(t.on?.level)));
    const level = targets[0];
    await c.page.mouse.click(frame.x + ((level.x + level.w / 2) / 480) * frame.w, frame.y + ((level.y + level.h / 2) / 270) * frame.h);
    await c.page.waitForFunction(() => sluice.loading.state !== 'up', null, { timeout: 5000 }).catch(() => {});
    const after = await c.read(() => ({ shell: sluice.shell.state, state: sluice.loading.state }));
    check("a click on the title's first level while it is up does not start it, and begins the fade", after.shell === 'title' && after.state !== 'up', JSON.stringify(after));
    await c.close();
  }

  // Criterion 2, in its own time: the page opened again so that its first moments are watched.
  const full = await open({ mode: 'dry', title: true, governor: true, loading: true });
  {
    const log = await watched(full);
    const up = named(log, 'up');
    const going = named(log, 'going');
    const gone = named(log, 'gone');
    const first = going[0];
    const born = log.find((e) => e.state !== null);
    check('window.sluice is there only once a frame has been drawn: the picture is up by then, not waiting, and the readouts are drawn', born && born.state === 'up' && born.lit > 2000, `${born?.state}, ${born?.lit} lit pixels`);
    check('it is up, there and whole, until it begins to go', up.length > 5 && up.every((e) => e.there && e.opacity === 1), `${up.length} frames up`);
    check('it begins to go no sooner than the hold after the page began (1.2 s of the frame\'s clock)', first && first.t >= 1200, `at ${first?.t.toFixed(0)} ms`);
    const fall = going.map((e) => e.opacity);
    check('it fades with an opacity between 1 and 0 that only falls, on the element too', going.length >= 2 && fall.every((o, i) => o > 0 && o < 1 && (i === 0 || o <= fall[i - 1])) && going.every((e) => e.there), `${going.length} frames, ${fall.map((o) => o.toFixed(2)).join(' ')}`);
    const took = span(log);
    check('the fade takes about 0.4 s', took !== null && took > 250 && took < 800, `${took?.toFixed(0)} ms`);
    check('and it is gone from the page after, with the title standing and the game not started', gone.length === 1 && !gone[0].there && log.every((e) => e.shell === null || e.shell === 'title') && (await full.read(() => document.getElementById('loading') === null && sluice.game.time === 0)));
    const own = await full.read(() => ({ hold: sluice.loading.hold, fade: sluice.loading.fade, search: location.search }));
    check('opened with loading: true the hold is left at its own, 1.2 s, and the fade at 0.4', own.hold === 1.2 && own.fade === 0.4 && !/hold=/.test(own.search), JSON.stringify(own));
    full.fullTime = took;
    await full.page.keyboard.press('Space');
    check('a press after that starts the level as before', (await full.read(() => sluice.shell.state)) === 'playing');
  }
  const fullTook = full.fullTime;
  await full.close();

  // Criterion 6: motion less halves the fade, motion still cuts it.
  for (const [word, test] of [
    ['less', (log, took) => took > 40 && took < fullTook * 0.8 && named(log, 'going').every((e) => e.opacity > 0 && e.opacity < 1)],
    ['still', (log) => named(log, 'going').length === 0 && log.every((e) => e.opacity === null || e.opacity === 0 || e.opacity === 1) && named(log, 'gone').length === 1],
  ]) {
    const m = await open({ mode: 'dry', title: true, governor: true, loading: true });
    const log = await watched(m, motionIs(word));
    const took = span(log);
    const set = await m.read(() => sluice.settings.motion);
    check(`with motion ${word} the fade is ${word === 'less' ? 'half as long' : 'a cut, never an opacity between 0 and 1'}`, set === word && test(log, took), `${set}: ${named(log, 'going').length} frames going, ${took?.toFixed(0) ?? 'none'} ms against ${fullTook?.toFixed(0)} ms`);
    await m.close();
  }

  // Criterion 4: the game never waits for the picture. One refused is never shown and leaves no
  // broken mark; one that has not come when the game is ready is never shown either.
  {
    const r = await open({ mode: 'dry', title: true, governor: true, loading: true });
    await r.page.route('**/art/title.webp', (route) => route.abort());
    const log = await watched(r);
    const shown = log.filter((e) => e.state === 'up' || e.state === 'going');
    const left = await r.read(() => ({ img: document.getElementById('loading'), shell: sluice.shell.state, clock: sluice.shell.clock }));
    check('an image that is refused is never shown, and nothing of it is left on the page', shown.length === 0 && left.img === null && left.shell === 'title', `${shown.length} frames shown`);
    await waitShell(r, 0.3);
    check('and the game ran meanwhile, not waiting for it', (await r.read(() => sluice.shell.clock)) > left.clock);
    await r.close();
    const slow = await open({ mode: 'dry', title: true, governor: true, loading: true });
    await slow.page.route('**/art/title.webp', async (route) => {
      await new Promise((done) => setTimeout(done, 3000));
      await route.continue().catch(() => {});
    });
    const late = await watched(slow);
    const frames = late.filter((e) => e.state === 'up' || e.state === 'going');
    const first = late.find((e) => e.state === 'gone');
    check('an image that has not come when the game is ready is never shown: gone at once, with the title standing', frames.length === 0 && first && !first.there && first.shell === 'title', `${late.length} frames, first gone at ${first?.t.toFixed(0)} ms`);
    await slow.page.waitForTimeout(3600);
    check('and when it comes at last nothing is shown', (await slow.read(() => document.getElementById('loading'))) === null && (await slow.read(() => sluice.loading.state)) === 'gone');
    check('no errors from either', [...r.errors, ...slow.errors].filter((e) => !e.includes('ERR_FAILED')).length === 0, [...r.errors, ...slow.errors].join(' | '));
    await slow.close();
  }

  // Criterion 5: a message is never under it. The page never gets window.sluice in either case, so
  // it is opened with the page directly.
  {
    const base = await open({ mode: 'dry', title: true, governor: true, loading: true });
    const { page } = base;
    const origin = new URL(page.url()).origin;
    const msgOver = async (query) => {
      await page.goto(`${origin}/?${query}`);
      await page.waitForFunction(() => !document.getElementById('msg').hidden, null, { timeout: 30000 });
      await page.waitForTimeout(300);
      return page.evaluate(() => {
        const r = document.getElementById('frame').getBoundingClientRect();
        return { text: document.getElementById('msg').textContent, img: document.getElementById('loading'), top: document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.id };
      });
    };
    const level = await msgOver('dry&level=nope');
    check('an unknown level\'s message is shown with the picture gone from the page, not under it', /no level "nope"/i.test(level.text) && level.img === null && level.top === 'msg', JSON.stringify(level));
    // Neither WebGPU nor WebGL2. This browser has no GPU, and so no WebGPU adapter, but it has WebGL2 on the CPU, which the liquid
    // falls back to (below): both are taken away before the page's own scripts run, and the game is asked for its liquid.
    await page.addInitScript(neither);
    const gpu = await msgOver('quality=2');
    check(
      'with neither WebGPU nor WebGL2 the message says both reasons and the words, with the picture gone from the page, not under it',
      /no WebGPU/.test(gpu.text) && /no WebGL2/.test(gpu.text) && /needs WebGPU or WebGL2: try a current Chrome, Edge, Firefox or Safari\.$/.test(gpu.text) && gpu.img === null && gpu.top === 'msg',
      JSON.stringify(gpu),
    );
    await base.close();
  }

  // The fallback (plans/webgl.md part 8, `chooseLiquid` in src/liquids.js): a browser with no WebGPU plays on WebGL2. This browser is
  // such a one as it comes (WebGPU there and no adapter for it, WebGL2 on the CPU); it is asked again with WebGPU taken away altogether,
  // as a browser that never had it, and with `?soft`, which is WebGPU's alone and never falls back. Each page plays a second and a half.
  {
    const base = await open({ mode: 'dry', title: true });
    const { page } = base;
    const origin = new URL(page.url()).origin;
    // One page, asked in turn: an init script stays for every later load, so the one that takes WebGPU away is asked last.
    let errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(e.message));
    const asked = async (query, init = null) => {
      const tab = page;
      errors = [];
      if (init) await tab.addInitScript(init);
      await tab.goto(`${origin}/?play&hold=0&curtain=0&quality=2${query}`);
      const first = await tab
        .waitForFunction(() => (window.sluice ? { backend: sluice.backend, state: sluice.shell.state, t: sluice.game.time, particles: sluice.particles } : document.getElementById('msg').hidden ? null : { msg: document.getElementById('msg').textContent }), null, { timeout: 60000 })
        .then((h) => h.jsonValue())
        .catch(() => ({ timeout: true }));
      let later = null;
      if (first.backend) {
        await tab.waitForTimeout(1500);
        later = await tab.evaluate(() => ({ t: sluice.game.time, flags: sluice.record.recording.facts.liquid }));
      }
      return { ...first, later, errors };
    };
    const plays = (r) => r.backend === 'webgl2' && r.state === 'playing' && r.particles > 0 && r.later?.t > r.t && r.later.flags === 'gl' && r.errors.length === 0;
    const told = (r) => JSON.stringify({ backend: r.backend, state: r.state, particles: r.particles, t: r.t, later: r.later, msg: r.msg, errors: r.errors });
    const bare = await asked('');
    check('with no WebGPU adapter the liquid is WebGL2\'s and the game plays: its clock goes on, and the recording says gl', plays(bare), told(bare));
    const soft = await asked('&soft');
    check('?soft never falls back: the CPU adapter is WebGPU\'s, and with none its own words are shown', !soft.backend && /software WebGPU adapter|no graphics adapter/.test(soft.msg ?? '') && !/WebGL2/.test((soft.msg ?? '').replace(/WebGPU or WebGL2/, '')), told(soft));
    const none = await asked('', () => Object.defineProperty(navigator, 'gpu', { value: undefined, configurable: true }));
    check('and with no WebGPU in the browser at all', plays(none), told(none));
    await base.close();
  }

  // Criterion 6, the other half: ?play has no picture, and the tools' default opens past it.
  {
    const p = await open({ mode: 'dry' });
    const r = await p.read(() => ({ img: document.getElementById('loading'), loading: { ...sluice.loading }, search: location.search }));
    check('with ?play there is no picture on the page, and the rule says gone', r.img === null && r.loading.state === 'gone' && /(^|[?&])play(&|$)/.test(r.search), JSON.stringify(r.loading));
    check("a tool's open() holds the picture no time (?hold=0), and loading: true leaves the hold alone", r.loading.hold === 0 && /hold=0/.test(r.search));
    await p.close();
  }
}

console.log('-- the tools still open straight into play');
{
  const tool = await open({ mode: 'dry' });
  const r = await tool.read(() => ({ state: sluice.shell.state, quality: sluice.quality, pinned: sluice.governor.pinned, keys: Object.keys(sluice) }));
  check('open() skips the title', r.state === 'playing');
  await tool.waitGame(0.3);
  check("and the game's clock moves at once", (await tool.gameTime()) >= 0.3);
  check('the quality is pinned for a tool, so its pictures do not change with the machine', r.pinned && r.quality === 2);
  const want = ['game', 'sensors', 'particles', 'best', 'posted', 'log', 'tuning', 'camera', 'fx', 'sound', 'restart', 'teleport', 'hold', 'shell', 'start', 'pause', 'resume', 'ghost', 'quality', 'governor', 'save'];
  check('the test API loses nothing and gains the shell, the ghost and the quality', want.every((k) => r.keys.includes(k)), want.filter((k) => !r.keys.includes(k)).join() || r.keys.length + ' keys');
  const p = await tool.read(() => {
    sluice.pause();
    const a = sluice.shell.state;
    sluice.resume();
    return [a, sluice.shell.state];
  });
  check('pause and resume from a test', p.join() === 'paused,playing');
  check('no errors', tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
  // A tool asks for a level by its id, and the page is opened on it.
  const named = await open({ mode: 'dry', level: 'one' });
  const where = await named.read(() => ({ search: location.search, level: sluice.level.id }));
  check('open({ level }) puts the level in the address, and the page plays it', new URLSearchParams(where.search).get('level') === 'one' && where.level === 'one', where.search);
  await named.close();
}

console.log('-- the panel hook');
{
  // The panel is another part's: here a stand-in for its module is served in place of
  // src/panel.js, which keeps what it was handed on the page, to be checked against the modules.
  const FAKE = `export function mountPanel(arg) { window.__panel = { arg, mounts: (window.__panel?.mounts ?? 0) + 1, unmounts: window.__panel?.unmounts ?? 0 }; return { unmount() { window.__panel.unmounts++; } }; }`;
  const tool = await open({ mode: 'dry', title: true });
  const { page, read } = tool;
  const asked = [];
  page.on('request', (r) => r.url().includes('/src/panel.js') && asked.push(r.url()));
  await page.route('**/src/panel.js', (route) => route.fulfill({ contentType: 'text/javascript', body: FAKE }));
  await tool.page.waitForTimeout(600);
  check('without ?panel the panel is never fetched', asked.length === 0 && (await read(() => window.__panel)) === undefined);
  await page.keyboard.press('Backquote');
  await page.waitForFunction(() => window.__panel, null, { timeout: 10000 }).catch(() => {});
  check('the backtick mounts it, and leaves the title standing', asked.length === 1 && (await read(() => window.__panel?.mounts)) === 1 && (await read(() => sluice.shell.state)) === 'title');
  const knobs = await read(async () => {
    const k = window.__panel?.arg?.knobs ?? {};
    const [t, fx, cam, lights, sound, draw, post, game, gem, cur] = await Promise.all(['tuning', 'fx', 'camera', 'lights', 'sound', 'draw', 'post', 'game', 'parts/gem', 'curtain'].map((m) => import(`/src/${m}.js`)));
    // The rules' numbers are each kind's own objects, gathered: the magnet's is the gem rule's.
    const rules = game.ruleKnobs();
    return {
      keys: Object.keys(k).sort().join(),
      same: k.game === t.T && k.sparks === fx.FX && k.camera === cam.CAM && k.curtain === cur.CURTAIN && k.hint === (await import('/src/hints.js')).HINT && k.lights === lights.LIGHTS && k.sound === sound.S && k.picture === draw.DRAW && k.lens === post.P && k.game === sluice.tuning,
      rules: Object.keys(k.rules ?? {}).join() === Object.keys(rules).join() && Object.keys(rules).every((n) => k.rules[n] === rules[n]) && k.rules.magnet === gem.MAGNET,
    };
  });
  check('it is handed the knobs, each the one object at the top of its module, and the rules\' own', knobs.same && knobs.rules && knobs.keys === 'camera,curtain,game,hint,lens,lights,picture,rules,sound,sparks', knobs.keys);
  await page.keyboard.press('Space');
  await tool.waitGame(0.5);
  const a = await read(() => ({ ...window.__panel?.arg?.stats }));
  await tool.waitGame(0.5);
  const b = await read(() => ({ ...window.__panel?.arg?.stats, live: sluice.quality }));
  check('and stats that main keeps up to date every frame', a.frameMs > 0 && b.frameMs > 0 && b.stepMs >= 0 && b.stepMs <= b.frameMs + 50 && Number.isInteger(b.steps) && b.steps >= 0 && b.steps <= 3 && b.quality === b.live && b.frames > a.frames, JSON.stringify(b));
  await page.keyboard.press('Backquote');
  check('the backtick again unmounts it, and the game goes on', (await read(() => window.__panel?.unmounts)) === 1 && (await read(() => sluice.shell.state)) === 'playing');
  const url = new URL(page.url());
  url.search = '?dry&play&panel';
  await page.goto(url.href);
  await page.waitForFunction(() => window.sluice && window.__panel, null, { timeout: 20000 }).catch(() => {});
  check('?panel mounts it from the start', (await read(() => window.__panel?.mounts)) === 1 && asked.length === 2);
  check('no errors with the panel', tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}

console.log('-- two levels, with a made-up second one in the registry');
{
  // Level two is level one begun further along, with medals of its own that no run of a few
  // seconds can miss telling apart from level one's: a bronze here is a gold there.
  const TWO = `const two = { id: 'two', name: 'Level two', build() { const b = one.build(); return { ...b, start: { x: b.start.x + 40, y: b.start.y }, medals: [{ name: 'gold', time: 0.1 }, { name: 'silver', time: 0.2 }, { name: 'bronze', time: 600 }] }; } };`;
  const served = registry(TWO, 'one, two');
  check('the registry can be given a second level for the check', served !== REGISTRY && served.includes('LEVELS = [one, two]'));
  // A registry of three real levels gives the same: its own two and three are gone, list and import.
  const three = registry(TWO, 'one, two', `import one from './one.js';\nimport two from './two.js';\nimport three from './three.js';\n\nexport const LEVELS = [one, two, three];\n`);
  check('and so can a registry that has three levels already: theirs are left out, list and import', three === `import one from './one.js';\n\n${TWO}\nexport const LEVELS = [one, two];\n`);
  const tool = await open({ mode: 'dry', title: true });
  const { page, read } = tool;
  await page.route('**/src/levels/index.js', (route) => route.fulfill({ contentType: 'text/javascript', body: served }));
  const fresh = async (search) => {
    const url = new URL(page.url());
    // The title's picture is held no time, as open() holds it: it would take the first key.
    url.search = `${search}&hold=0&story=0`;
    await page.goto(url.href);
    await page.waitForFunction(() => window.sluice, null, { timeout: 20000 });
  };
  await fresh('?dry&quality=2');
  await read(() => localStorage.clear());
  await fresh('?dry&quality=2');
  const state = () => read(() => ({ shell: sluice.shell.state, level: sluice.level.id, time: sluice.game.time, start: sluice.game.player.x }));
  await page.waitForTimeout(400);
  const levels = await read(() => sluice.levels);
  const lines = await read(() => sluice.title.targets.filter((t) => Number.isInteger(t.on.level)).map((t) => t.on.level));
  check('the title shows both levels, a button each, the first chosen', levels.join() === 'one,two' && (await state()).level === 'one' && lines.join() === '0,1', `${levels.join()}; buttons for ${lines.join()}`);
  if (shots) await tool.shot(`${shots}/title-levels-960.png`);

  await page.keyboard.press('ArrowRight');
  const down = await state();
  await page.keyboard.press('ArrowLeft');
  const up = await state();
  check('right chooses the second and left the first, and the title stays', down.level === 'two' && down.shell === 'title' && up.level === 'one' && up.shell === 'title', `${down.level} then ${up.level}`);

  // A click on the second level's button chooses it, but with level one never cleared it is shut,
  // and the title stays to say what opens it.
  const tapLine = async (i) => {
    const at = await read((i) => {
      const t = sluice.title.targets.find((t) => t.on.level === i);
      const box = document.getElementById('frame').getBoundingClientRect();
      return { x: box.left + ((t.x + t.w / 2) / 480) * box.width, y: box.top + ((t.y + t.h / 2) / 270) * box.height };
    }, i);
    await page.mouse.click(at.x, at.y);
  };
  await tapLine(1);
  const shut = await state();
  check('a touch on a shut level chooses it and does not start it', shut.level === 'two' && shut.shell === 'title', JSON.stringify(shut));
  await page.keyboard.press('Space');
  check('nor does a key', (await state()).shell === 'title');

  // Each level's run is kept a different length, so that whose record is whose can be told.
  const clear = async (wait) => {
    await tool.waitGame(wait);
    const exit = await read(() => sluice.game.parts.find((p) => p.kind === 'exit'));
    await tool.teleport(exit.x + 4, exit.y + 10);
    await tool.waitFor(() => sluice.shell.state === 'cleared', 2);
    const won = await read(() => ({ run: sluice.run, save: sluice.save, level: sluice.level.id }));
    const until = (await read(() => sluice.shell.clock)) + SHELL.clearedHold + 0.3;
    while ((await read(() => sluice.shell.clock)) < until) await page.waitForTimeout(100);
    return won;
  };

  // Level one, chosen and cleared, opens level two and offers it.
  await page.keyboard.press('ArrowLeft');
  const fromTitle = await read(() => ({ level: sluice.level.id, best: sluice.save.best.time }));
  check('level one has no record of its own until it is cleared', fromTitle.level === 'one' && fromTitle.best === null);
  await page.keyboard.press('Space');
  const oneWon = await clear(0.3);
  check('a run of seconds on level one is gold, by its own medals', oneWon.run.medal === 'gold' && oneWon.level === 'one', `${oneWon.run.medal} in ${oneWon.run.time.toFixed(2)}s`);
  check('and the run says it opened level two', oneWon.run.opened === 'Level two' && (await read(() => sluice.title.open.join())) === 'true,true', `${oneWon.run.opened}`);
  if (shots) await tool.shot(`${shots}/cleared-onward-960.png`);
  await page.keyboard.press('KeyN');
  const onward = await state();
  check('clearing level one offers level two, and N goes on to it', onward.level === 'two' && onward.shell === 'playing' && onward.time < 0.3, JSON.stringify(onward));

  // Cleared, the last level offers no other: N goes again on the same level.
  const twoWon = await clear(1.2);
  await page.keyboard.press('KeyN');
  const stayed = await state();
  check('clearing the last level offers no other: N goes again on it', stayed.level === 'two' && stayed.shell === 'playing' && stayed.time < 0.3, JSON.stringify(stayed));
  check("a level's medals are its own: a run of seconds is bronze on level two", twoWon.run.medal === 'bronze' && twoWon.level === 'two', `${twoWon.run.medal} in ${twoWon.run.time.toFixed(2)}s`);
  check('and clearing it opens nothing more', twoWon.run.opened === null);
  const ghostTwo = await read(() => ({ length: sluice.ghost?.length ?? null, best: sluice.save.best.time }));
  const record = await read(() => JSON.parse(localStorage.getItem('sluice.save.v2')));
  check(
    'each level has its own record, side by side',
    Object.keys(record.levels).sort().join() === 'one,two' && near(record.levels.one.time, oneWon.run.time) && near(record.levels.two.time, twoWon.run.time) && record.levels.one.time !== record.levels.two.time,
    `one ${record.levels.one?.time}, two ${record.levels.two?.time}`,
  );
  check("and its own ghost: the one raced on level two is level two's run", ghostTwo.best === record.levels.two.time && ghostTwo.length !== null && Math.abs(ghostTwo.length - twoWon.run.time) < 0.2, `ghost ${ghostTwo.length?.toFixed(2)}s, run ${twoWon.run.time.toFixed(2)}s`);

  // Level two open, a touch on its line chooses it and starts it.
  await fresh('?dry&quality=2');
  await page.waitForTimeout(300);
  await tapLine(1);
  const tapped = await state();
  check('a touch on an open level on the title chooses it and starts it', tapped.level === 'two' && tapped.shell === 'playing', JSON.stringify(tapped));
  check('and it is that level that is played: it begins where it begins', tapped.start === (await read(async () => (await import('/src/levels/index.js')).LEVELS[1].build().start.x)));

  // The address names a level, and one that is not there is refused by name.
  await fresh('?dry&quality=2&play&level=two');
  const addressed = await state();
  const ghostOne = await read(() => sluice.ghost?.length ?? null);
  check('?level=two opens straight into level two, with its record', addressed.level === 'two' && addressed.shell === 'playing' && Math.abs(ghostOne - twoWon.run.time) < 0.2);
  const errorsBefore = tool.errors.length;
  const url = new URL(page.url());
  url.search = '?dry&level=nowhere';
  await page.goto(url.href);
  await page.waitForTimeout(800);
  const refused = await read(() => ({ msg: document.getElementById('msg')?.textContent ?? '', shown: !document.getElementById('msg')?.hidden, api: !!window.sluice }));
  check('a level that is not in the registry is refused by name, on the page', refused.shown && refused.msg.includes('"nowhere"') && !refused.api, refused.msg);
  const unexpected = tool.errors.slice(errorsBefore).filter((e) => !e.includes('no level "nowhere"'));
  check('no errors with two levels but the one refused', tool.errors.slice(0, errorsBefore).length === 0 && unexpected.length === 0, [...tool.errors].join(' | '));
  await tool.close();
}

console.log('-- the title with one, three and eight levels, made up for the check');
{
  // Made-up levels, each level one under another name, so that the list is as long as the check
  // asks; all but the first are served after level one for the length of the check.
  const NAMES = ['Coldstore', 'Floodgate', 'Level four', 'Level five', 'Level six', 'Level seven', 'Level eight'];
  const madeUp = (n) => {
    const ids = NAMES.slice(0, n - 1).map((_, i) => `m${i + 2}`);
    const code = ids.map((id, i) => `const ${id} = { id: '${id}', name: '${NAMES[i]}', build: () => one.build() };`).join('\n');
    return registry(code, ['one', ...ids].join(', '));
  };
  // What the readouts drew as lit in a box of their own pixels, and how many of those pixels are
  // each of some colours.
  const pixels = (read, box, colours = []) =>
    read(
      async ([box, colours]) => {
        const { C } = await import('/src/palette.js');
        const want = colours.map((c) => [1, 3, 5].map((i) => parseInt(C[c].slice(i, i + 2), 16)).join());
        const d = document.getElementById('hud').getContext('2d').getImageData(...box).data;
        const out = { lit: 0, ...Object.fromEntries(colours.map((c) => [c, 0])) };
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] === 0) continue;
          out.lit++;
          const j = want.indexOf(`${d[i]},${d[i + 1]},${d[i + 2]}`);
          if (j >= 0 && d[i + 3] === 255) out[colours[j]]++;
        }
        return out;
      },
      [box, colours],
    );
  const lineBoxes = (read) => read(async () => (await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))), sluice.title.targets).filter((t) => Number.isInteger(t.on.level)));
  // Each level's button on the screen, under the words beneath the name and clear of the line at
  // the foot.
  const onScreen = (lines) => lines.every((t) => t.x >= 0 && t.y >= 101 && t.x + t.w <= 480 && t.y + t.h <= HUD.footY - 2);

  for (const [n, touchy] of [
    [1, false],
    [3, false],
    [8, false],
    [3, true],
  ]) {
    const phone = touchy ? { viewport: { width: 844, height: 390 }, context: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } } : {};
    const tool = await open({ mode: 'dry', title: true, ...phone });
    const { page, read } = tool;
    const served = madeUp(n);
    await page.route('**/src/levels/index.js', (route) => route.fulfill({ contentType: 'text/javascript', body: served }));
    const fresh = async (search = '?dry&quality=2') => {
      const url = new URL(page.url());
      url.search = `${search}&hold=0&story=0`;
      await page.goto(url.href);
      await page.waitForFunction(() => window.sluice, null, { timeout: 20000 });
      await page.waitForTimeout(300);
    };
    const where = `${n} level${n > 1 ? 's' : ''}${touchy ? ' on a phone' : ''}`;
    await fresh();
    await read(() => localStorage.clear());
    await fresh();
    const title = () => read(async () => (await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))), { ...sluice.title, state: sluice.shell.state, level: sluice.level.id }));
    // Where a box of the readouts' pixels is on the page, its middle, for a tap or a click.
    const middleOf = (t) =>
      read((t) => {
        const box = document.getElementById('frame').getBoundingClientRect();
        return { x: box.left + ((t.x + t.w / 2) / 480) * box.width, y: box.top + ((t.y + t.h / 2) / 270) * box.height };
      }, t);
    const tap = async (t) => {
      const at = await middleOf(t);
      if (touchy) await page.touchscreen.tap(at.x, at.y);
      else await page.mouse.click(at.x, at.y);
    };
    let t = await title();
    const lines = await lineBoxes(read);
    const shown = Math.min(n, PER_PAGE);
    check(`${where}: the title shows ${shown === n ? 'every one' : `${shown} at a time`}, a button each, on the screen and clear of the foot`, lines.length === shown && onScreen(lines) && t.level === 'one', JSON.stringify(lines.map((l) => [l.x, l.y, l.w, l.h])));
    // With no record, only the first is open, and none is cleared: no button has a medal or a clock.
    const first = await pixels(read, [lines[0].x, lines[0].y, lines[0].w, lines[0].h], ['silver', 'yellow', 'orange']);
    check(`${where}: with no record only the first is open, and it shows no best clock`, t.open.join() === [true, ...new Array(n - 1).fill(false)].join() && first.silver === 0, `${t.open.join()}; ${JSON.stringify(first)}`);
    if (shots) await tool.shot(`${shots}/title-${n}${touchy ? '-phone' : '-960'}.png`);

    if (touchy) {
      // On a phone the lines are clear of the buttons along the top right, and a tap on a line chooses it.
      const buttons = await read(() =>
        [...document.querySelectorAll('.pad')]
          .filter((b) => getComputedStyle(b).display !== 'none' && getComputedStyle(b).visibility !== 'hidden' && getComputedStyle(b).opacity !== '0' && !b.hidden)
          .map((b) => b.getBoundingClientRect())
          .map((r) => ({ x: r.x, y: r.y, w: r.width, h: r.height })),
      );
      const css = await Promise.all(lines.map(async (l) => ({ ...(await middleOf(l)), l })));
      const hud = await read(() => {
        const r = document.getElementById('frame').getBoundingClientRect();
        return { x: r.x, y: r.y, k: r.width / 480 };
      });
      const under = lines.filter((l) => buttons.some((b) => hud.x + l.x * hud.k < b.x + b.w && hud.x + (l.x + l.w) * hud.k > b.x && hud.y + l.y * hud.k < b.y + b.h && hud.y + (l.y + l.h) * hud.k > b.y));
      check(`${where}: the title shows none of the page's own buttons, so none is over a level`, under.length === 0 && buttons.length === 0, `${buttons.length} buttons shown; ${under.length} levels under one; levels ${Math.round(lines[0].h * hud.k)}px tall`);
      await tap(lines[1]);
      t = await title();
      check(`${where}: a tap on a shut level chooses it, and the title stays and says what opens it`, t.chosen === 1 && t.state === 'title' && t.level === 'm2', JSON.stringify({ chosen: t.chosen, state: t.state }));
      if (shots) await tool.shot(`${shots}/title-shut-phone.png`);
      await tap(lines[0]);
      t = await title();
      check(`${where}: a tap on the open one chooses it and starts it`, t.chosen === 0 && t.state === 'playing' && t.level === 'one', JSON.stringify({ chosen: t.chosen, state: t.state }));
    } else if (n === 3) {
      // A shut level chosen by key says what opens it when a start is asked of it: down is the
      // level a row under, the third.
      await page.keyboard.press('ArrowDown');
      const before = await pixels(read, [40, HUD.footY - 4, 400, 14], ['yellow']);
      await page.keyboard.press('Space');
      await page.waitForTimeout(250);
      t = await title();
      const after = await pixels(read, [40, HUD.footY - 4, 400, 14], ['yellow']);
      check(`${where}: a key on a shut level does not start it, and lights what opens it`, t.state === 'title' && t.level === 'm3' && after.yellow > before.yellow + 20, `${before.yellow} then ${after.yellow} yellow pixels on the line at the foot`);
      if (shots) await tool.shot(`${shots}/title-shut-960.png`);
      // Every level is reached by its address whether it is open or not, straight into play or
      // on the title, where it may be started: that is how the tools reach a level to check it.
      await fresh('?dry&quality=2&play&level=m3');
      const played = await title();
      await fresh('?dry&quality=2&level=m3');
      const named = await title();
      await page.keyboard.press('Space');
      const started = await title();
      check(`${where}: a shut level named in the address is played, and may be started from the title`, played.state === 'playing' && played.level === 'm3' && named.state === 'title' && named.open.join() === 'true,false,true' && started.state === 'playing' && started.level === 'm3', `${played.level} ${played.state}; ${named.open.join()}; ${started.state}`);
      // Cleared once, level one opens Coldstore and leaves Floodgate shut; an old record does the same.
      await read(() => localStorage.setItem('sluice.save.v2', JSON.stringify({ v: 2, levels: { one: { time: 70, gems: 16, blooms: 2, gold: true } } })));
      await fresh();
      t = await title();
      const b0 = (await lineBoxes(read))[0];
      const got = await pixels(read, [b0.x, b0.y, b0.w, b0.h], ['silver', 'orange', 'yellow']);
      check(`${where}: level one cleared opens the second and leaves the third shut`, t.open.join() === 'true,true,false' && t.cleared.join() === 'true,false,false', `${t.open.join()}; cleared ${t.cleared.join()}`);
      check(`${where}: and its button shows its gold medal and its best clock`, got.silver > 20 && got.orange > 5 && got.yellow > 10, JSON.stringify(got));
      if (shots) await tool.shot(`${shots}/title-3-record-960.png`);
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
      t = await title();
      check(`${where}: and the second, now open, is started by a key`, t.state === 'playing' && t.level === 'm2', JSON.stringify({ level: t.level, state: t.state }));
      await read(() => {
        localStorage.clear();
        localStorage.setItem('sluice.best.v1', JSON.stringify({ time: 123.4, gems: 3, blooms: 2 }));
      });
      await fresh();
      t = await title();
      check(`${where}: an old record of the first level, from before there were levels, opens the second`, t.open.join() === 'true,true,false' && t.cleared.join() === 'true,false,false', t.open.join());
    } else if (n === 8) {
      // Eight are paged six at a time: the chosen one is always on the page shown, and the arrows
      // turn the page.
      const arrows = (await read(() => sluice.title.targets)).filter((x) => x.on.page);
      for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowDown');
      t = await title();
      const after = await lineBoxes(read);
      check(`${where}: down past the last row turns to the page the chosen one is on`, t.chosen === 6 && t.top === PER_PAGE && after.map((l) => l.on.level).join() === '6,7' && onScreen(after), `chosen ${t.chosen}, top ${t.top}, shown ${after.map((l) => l.on.level).join()}`);
      if (shots) await tool.shot(`${shots}/title-8-end-960.png`);
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowRight');
      t = await title();
      check(`${where}: and there is nothing past the last`, t.chosen === 7 && t.top === PER_PAGE, `chosen ${t.chosen}`);
      const back = await read(async () => (await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))), sluice.title.targets).find((x) => x.on.page === -1));
      await tap(back);
      t = await title();
      check(`${where}: a click on the arrow back turns the grid a page and chooses nothing`, arrows.length === 1 && arrows[0].on.page === 1 && !!back && t.top === 0 && t.chosen === 7 && t.state === 'title', `top ${t.top}, chosen ${t.chosen}`);
      const on = await read(async () => (await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))), sluice.title.targets).find((x) => x.on.page === 1));
      await tap(on);
      check(`${where}: and the arrow on turns it on again`, !!on && (await title()).top === PER_PAGE);
    } else {
      // One level: one button, and the title as it was around it, with its line of keys at the foot.
      const name = await pixels(read, [140, 30, 200, 60]);
      check(`${where}: the name, the button and the line of keys are all there`, name.lit > 2000 && lines[0].on.level === 0 && (await pixels(read, [100, HUD.footY - 2, 280, 10], ['silver'])).silver > 50);
    }
    check(`${where}: no errors`, tool.errors.length === 0, tool.errors.join(' | '));
    await tool.close();
  }
}

console.log('-- the run keeps the marks it made, and which are new');
{
  const tool = await open({ mode: 'dry', title: true });
  const { page, read } = tool;
  await read(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => window.sluice);
  await page.keyboard.press('Space');
  // Two gems taken, then the exit, in a few seconds: a gold medal, and nothing else of the four.
  const g = await read(() => sluice.game.parts.filter((p) => p.kind === 'gem' && !p.gold).slice(0, 2));
  for (const m of g) {
    await tool.teleport(m.x - 5, m.y - 7);
    await tool.waitGame(0.3);
  }
  const exit = await read(() => sluice.game.parts.find((p) => p.kind === 'exit'));
  await tool.teleport(exit.x + 4, exit.y + 10);
  await tool.waitFor(() => sluice.shell.state === 'cleared', 2);
  const until = (await read(() => sluice.shell.clock)) + SHELL.clearedHold + 0.4;
  while ((await read(() => sluice.shell.clock)) < until) await page.waitForTimeout(100);
  const run = await read(() => sluice.run);
  check('the run says its four marks: the gold medal got, the gems, the blooms and the golden gem not', JSON.stringify(run.marks) === JSON.stringify({ gems: false, blooms: false, gold: false, medal: true }), JSON.stringify(run.marks));
  check('and that the gold medal is new to the record, and nothing else', JSON.stringify(run.added) === JSON.stringify({ gems: false, blooms: false, gold: false, medal: true }), JSON.stringify(run.added));
  if (shots) await tool.shot(`${shots}/cleared-marks-960.png`);
  await page.keyboard.press('KeyR');
  await tool.waitGame(0.3);
  const again = await read(() => ({ marks: sluice.run?.marks ?? null }));
  check('a run again from the cleared screen is a new run', again.marks === null);
  check('no errors on the cleared screen', tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}

console.log('-- what has been found, kept and shown on the title');
{
  // A made-up second level that is level one with a magnet on a plinth where the player stands at
  // the start, assuming the twin burner. Picking up the magnet is finding it; the twin is
  // assumed, and is not.
  const GIFTS = `const gifts = { id: 'gifts', name: 'Gifts', build() { const b = one.build(); return { ...b, assumes: ['twin'], parts: [{ kind: 'upgrade', id: 'magnet', gift: 'magnet', x: b.start.x + 5, y: b.start.y + 7 }, ...b.parts] }; } };`;
  const served = registry(GIFTS, 'one, gifts');
  check('the registry can be given a level with a gift in it for the check', served.includes('LEVELS = [one, gifts]'));
  // The level with the gift comes after level one, and is open only once level one is cleared.
  const CLEARED = JSON.stringify({ v: 2, levels: { one: { time: 100 } } });
  const tool = await open({ mode: 'dry', title: true });
  const { page, read } = tool;
  await page.route('**/src/levels/index.js', (route) => route.fulfill({ contentType: 'text/javascript', body: served }));
  const fresh = async (search) => {
    const url = new URL(page.url());
    // The title's picture is held no time, as open() holds it: it would take the first key.
    url.search = `${search}&hold=0&story=0`;
    await page.goto(url.href);
    await page.waitForFunction(() => window.sluice, null, { timeout: 20000 });
    await page.waitForTimeout(400);
  };
  // How many bright pixels the title has in its bottom left corner, where what was found is shown.
  const corner = () =>
    read(() => {
      const c = document.getElementById('hud');
      const d = c.getContext('2d').getImageData(0, c.height - 18, 140, 18).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) n += d[i + 3] > 200 && d[i] + d[i + 1] + d[i + 2] > 300 ? 1 : 0;
      return n;
    });
  await fresh('?dry&quality=2');
  await read((cleared) => {
    localStorage.clear();
    localStorage.setItem('sluice.save.v2', cleared);
  }, CLEARED);
  await fresh('?dry&quality=2');
  const none = await corner();
  check('with nothing found, the title shows nothing found', none === 0 && (await read(() => sluice.found.length)) === 0, `${none} bright pixels in the corner`);

  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await tool.waitGame(0.5);
  const played = await read(() => ({ level: sluice.level.id, kit: [...sluice.game.kit], found: sluice.found, raw: JSON.parse(localStorage.getItem('sluice.save.v2') ?? 'null'), said: sluice.log.filter((e) => e.type === 'upgrade').length }));
  check('a gift picked up in a level is held, and said', played.level === 'gifts' && played.kit.join() === 'twin,magnet' && played.said === 1, JSON.stringify(played.kit));
  check('and kept as found in the record at once, the gift the level assumed not among it', played.found.join() === 'magnet' && played.raw?.found?.join() === 'magnet' && played.raw.v === 2, JSON.stringify(played.raw));

  await fresh('?dry&quality=2');
  const shown = await corner();
  check('the title shows what has been found, after a reload', shown > 40 && (await read(() => sluice.found.join())) === 'magnet', `${shown} bright pixels in the corner`);
  if (shots) await tool.shot(`${shots}/title-found-960.png`);
  await page.keyboard.press('Space');
  await tool.waitGame(0.2);
  const first = await read(() => ({ level: sluice.level.id, kit: [...sluice.game.kit], pack: sluice.game.pack }));
  check('level one, entered from the title, starts with nothing held, whatever the record has found', first.level === 'one' && first.kit.length === 0 && first.pack.fuelSeconds === 1, JSON.stringify(first));

  await read(() => localStorage.setItem('sluice.save.v2', JSON.stringify({ v: 2, levels: { one: { time: 100 } }, found: ['frost', 'magnet', 'twin'] })));
  await fresh('?dry&quality=2');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  // Read once a step has run: the magnet's plinth is under the start, so the first step takes it, and a read made before any step
  // (time 0) finds only the twin. It read at once until 2026-12-10, and since Deadweight's merge (edbff90) no step had come by then.
  await tool.waitGame(0.2);
  const second = await read(() => ({ level: sluice.level.id, kit: [...sluice.game.kit], fuel: sluice.game.pack.fuelSeconds, time: sluice.game.time }));
  check('the level with a gift in it, entered from the title, starts with what it assumes, whatever the record has found, and one it lists that the game no longer has (frost) is no harm', second.level === 'gifts' && second.kit.join() === 'twin,magnet' && second.fuel === 1.6, JSON.stringify(second));
  // The title shows a mark for each gift found: the twin burner, the magnet, the ember and the keel.
  await read(() => localStorage.setItem('sluice.save.v2', JSON.stringify({ v: 2, levels: { one: { time: 100 } }, found: ['twin', 'magnet', 'ember', 'keel'] })));
  await fresh('?dry&quality=2');
  const threeMarks = await corner();
  const edge = await read(() => {
    const c = document.getElementById('hud');
    const d = c.getContext('2d').getImageData(0, c.height - 18, c.width, 18).data;
    let far = 0;
    for (let y = 0; y < 18; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 200 && d[(y * c.width + x) * 4] + d[(y * c.width + x) * 4 + 1] + d[(y * c.width + x) * 4 + 2] > 300) far = Math.max(far, x);
    return { far, found: sluice.found.join() };
  });
  check('with all four gifts found, the title shows four marks, more than it did for one, and the ember and the keel among them', threeMarks > shown && edge.found.split(',').includes('ember') && edge.found.split(',').includes('keel'), `${threeMarks} bright pixels in the corner against ${shown}, furthest at ${edge.far}, found ${edge.found}`);
  if (shots) {
    await fresh('?dry&quality=2');
    await tool.shot(`${shots}/title-found-all-960.png`);
  }
  check('no errors with gifts found', tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}

console.log('-- the menus, by click and by key, on a desk');
{
  // The real registry, with no record: level one open, the rest shut. Every screen is worked by
  // its buttons, clicked where they are drawn, and by the keys they say; a click on nothing does
  // nothing.
  // Waits on the shell's own clock, which runs on the game's fixed steps in every state.
  const waitShell = async (tool, seconds) => {
    const until = (await tool.read(() => sluice.shell.clock)) + seconds;
    while ((await tool.read(() => sluice.shell.clock)) < until) await tool.page.waitForTimeout(50);
  };
  const tool = await open({ mode: 'dry', title: true });
  const { page, read } = tool;
  await read(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => window.sluice);
  await page.waitForTimeout(300);
  const st = () => read(() => ({ shell: sluice.shell.state, level: sluice.level.id, chosen: sluice.title.chosen, time: sluice.game.time, settings: sluice.settings.open }));
  const targets = () => read(async () => (await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))), sluice.title.targets));
  // A click at a place in the readouts' pixels, found on the frame every layer fills.
  const clickAt = async (x, y) => {
    const box = await read(() => { const r = document.getElementById('frame').getBoundingClientRect(); return { x: r.x, y: r.y, k: r.width / 480 }; });
    await page.mouse.click(box.x + x * box.k, box.y + y * box.k);
    await new Promise((r) => setTimeout(r, 50));
  };
  const click = async (test) => {
    const t = (await targets()).find(test);
    if (t) await clickAt(t.x + t.w / 2, t.y + t.h / 2);
    return !!t;
  };
  const clear = async () => {
    await tool.waitGame(0.3);
    const exit = await read(() => sluice.game.parts.find((p) => p.kind === 'exit'));
    await tool.teleport(exit.x + 4, exit.y + 10);
    await tool.waitFor(() => sluice.shell.state === 'cleared', 2);
    await waitShell(tool, SHELL.clearedHold + 0.2);
  };
  // Clicks on the name, the band between the buttons and the foot, which are nothing.
  const nothing = async () => {
    for (const [x, y] of [[240, 50], [240, 262], [12, 200]]) await clickAt(x, y);
  };
  let s;
  await nothing();
  s = await st();
  check('a click on nothing on the title does nothing', s.shell === 'title' && s.chosen === 0 && s.level === 'one', JSON.stringify(s));
  const shown = (await targets()).map((t) => JSON.stringify(t.on)).join(' ');
  // A button for each level of the first page (`PER_PAGE` of them), the arrow on to the next page when the registry has more than a page holds, and the settings.
  // and, with bonus levels in the registry, the button at the top right that goes to them.
  const want = [...LEVELS.slice(0, PER_PAGE).map((_, i) => JSON.stringify({ level: i })), ...(LEVELS.length > PER_PAGE ? ['{"page":1}'] : []), '{"settings":"open"}', '{"help":"open"}', '{"section":true}'].join(' ');
  check('the title draws a button for each level of its first page, the arrow on when there is more than a page, one for the settings, one for the help and one for the bonus levels, and nothing else to press', shown === want, shown);
  // The HELP plate is drawn clear of the name's sign, of the settings plate and of every level's button: what is drawn, which is each target less the
  // reach it is given beyond it (the reach of one may lie under the next's, as the buttons' do, and the phone's check holds that none lies over another).
  const REACHED = 4;
  const drawnOf = (t) => ({ x: t.x + REACHED, y: t.y + REACHED, w: t.w - 2 * REACHED, h: t.h - 2 * REACHED });
  const meets = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  {
    const all = await targets();
    const help = all.find((t) => t.on.help === 'open');
    const plate = help && drawnOf(help);
    const word = textWidth('AQUACLYSM') * HUD.nameCell;
    const sign = { x: Math.round((480 - word) / 2) - 14, y: HUD.nameY - 10, w: word + 28, h: 5 * HUD.nameCell + 20 };
    const others = all.filter((t) => t !== help && !t.on.section).map((t) => ({ name: JSON.stringify(t.on), ...drawnOf(t) }));
    const under = others.filter((o) => meets(plate, o)).map((o) => o.name);
    const settings = others.find((o) => o.name === '{"settings":"open"}');
    check(
      'on the title the HELP plate is beside the settings plate at the top left, on its row, clear of the name\'s sign, of the settings plate and of every level\'s button',
      !!plate && !!settings && !meets(plate, sign) && under.length === 0 && plate.y === settings.y && plate.x >= settings.x + settings.w && plate.x + plate.w < 240 && plate.y + plate.h < sign.y + sign.h,
      JSON.stringify({ plate, settings, sign, under }),
    );
  }
  check('a click on a shut level chooses it and does not start it', (await click((t) => t.on.level === 1)) && ((s = await st()), s.shell === 'title' && s.chosen === 1), JSON.stringify(s));
  check('a click on an open level starts it', (await click((t) => t.on.level === 0)) && ((s = await st()), s.shell === 'playing' && s.level === 'one'), JSON.stringify(s));

  // The pause, by its buttons.
  await tool.waitGame(0.5);
  await page.keyboard.press('Escape');
  const pauseOn = (await targets()).map((t) => JSON.stringify(t.on)).join(' ');
  check('the pause draws RESUME, RESTART, SETTINGS, MENU, FULLSCREEN and the way into the help, and nothing else to press', /^"resume" "restart" \{"settings":"open"\} "menu"( "full")? \{"help":"open"\}$/.test(pauseOn), pauseOn);
  {
    const all = await targets();
    const help = all.find((t) => t.on.help === 'open');
    const plate = help && drawnOf(help);
    const word = { x: Math.round((480 - textWidth('PAUSED', 4)) / 2), y: HUD.pausedY, w: textWidth('PAUSED', 4), h: 20 };
    const others = all.filter((t) => t !== help).map((t) => ({ name: JSON.stringify(t.on), ...drawnOf(t) }));
    const under = others.filter((o) => meets(plate, o)).map((o) => o.name);
    // The readouts keep the top left to the band of 31 pixels under row 5 (tools/phone.mjs holds it so); the column of buttons is centred.
    const column = { x: Math.round((480 - HUD.pauseW) / 2), y: HUD.pauseY };
    check(
      'on the pause the HELP plate is under the readouts\' band at the top left, clear of the word PAUSED, of SETTINGS and of every button of the column',
      !!plate && plate.y >= 5 + 31 + 1 && !meets(plate, word) && under.length === 0 && plate.x + plate.w < column.x && others.find((o) => o.name === '{"settings":"open"}') !== undefined,
      JSON.stringify({ plate, word, column, under }),
    );
  }
  await nothing();
  check('a click on nothing on the pause does nothing', (await st()).shell === 'paused');
  check('a click on RESTART starts the level again', (await click((t) => t.on === 'restart')) && ((s = await st()), s.shell === 'playing' && s.time < 0.3), JSON.stringify(s));
  await tool.waitGame(0.5);
  await page.keyboard.press('Escape');
  check('a click on SETTINGS opens the settings over the pause', (await click((t) => t.on.settings === 'open')) && (await st()).settings === true);
  await page.keyboard.press('Escape');
  check('a click on RESUME goes on', (await st()).shell === 'paused' && (await click((t) => t.on === 'resume')) && (await st()).shell === 'playing');
  await page.keyboard.press('Escape');
  check('a click on MENU goes to the title, the level left chosen and reset', (await click((t) => t.on === 'menu')) && ((s = await st()), s.shell === 'title' && s.chosen === 0 && s.level === 'one' && s.time === 0), JSON.stringify(s));
  await page.keyboard.press('Enter');
  await tool.waitGame(0.5);
  await page.keyboard.press('Escape');
  await page.keyboard.press('KeyQ');
  s = await st();
  check('Q on the pause goes to the menu as MENU does', s.shell === 'title' && s.chosen === 0 && s.time === 0, JSON.stringify(s));

  // The cleared screen, by its buttons.
  await page.keyboard.press('Enter');
  await clear();
  const clearedOn = (await targets()).map((t) => JSON.stringify(t.on)).join(' ');
  check('the cleared screen draws NEXT, AGAIN and MENU, and nothing else to press', clearedOn === '"next" "again" "menu"', clearedOn);
  await nothing();
  check('a click on nothing on the cleared screen does nothing', (await st()).shell === 'cleared');
  check('a click on AGAIN plays the level again', (await click((t) => t.on === 'again')) && ((s = await st()), s.shell === 'playing' && s.level === 'one' && s.time < 0.3), JSON.stringify(s));
  await clear();
  check('a click on MENU goes to the title, the level left chosen and reset', (await click((t) => t.on === 'menu')) && ((s = await st()), s.shell === 'title' && s.chosen === 0 && s.level === 'one' && s.time === 0), JSON.stringify(s));
  await page.keyboard.press('Enter');
  await clear();
  check('a click on NEXT plays the next level', (await click((t) => t.on === 'next')) && ((s = await st()), s.shell === 'playing' && s.level === 'two' && s.chosen === 1 && s.time < 0.3), JSON.stringify(s));
  await clear();
  await page.keyboard.press('Escape');
  s = await st();
  check('Escape on the cleared screen goes to the menu, that level left chosen', s.shell === 'title' && s.chosen === 1 && s.level === 'two' && s.time === 0, JSON.stringify(s));
  check('no errors with the menus', tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();

  // The last level of a registry that says no `curtain`: its cleared screen is the panel, without NEXT, and has no last screen to it; Enter plays it again.
  // (Sluice, the real registry's last, says one: its ending is the next block's.)
  const lastId = 'm2';
  const built1 = levelById('one').build();
  const last = await open({ mode: 'dry', title: true });
  const servedLast = registry(`const m2 = { id: 'm2', name: 'Last', build: () => one.build() };`, 'one, m2');
  await last.page.route('**/src/levels/index.js', (route) => route.fulfill({ contentType: 'text/javascript', body: servedLast }));
  {
    const url = new URL(last.page.url());
    url.search = `?dry&quality=2&hold=0&story=0&level=${lastId}`;
    await last.page.goto(url.href);
    await last.page.waitForFunction(() => window.sluice, null, { timeout: 20000 });
  }
  await last.page.waitForTimeout(300);
  await last.page.keyboard.press('Enter');
  await last.waitGame(0.3);
  const exit = await last.read(() => sluice.game.parts.find((p) => p.kind === 'exit'));
  await last.teleport(exit.x + 4, exit.y + 10);
  await last.waitFor(() => sluice.shell.state === 'cleared', 2);
  await waitShell(last, SHELL.clearedHold + 0.2);
  const lastOn = (await last.read(async () => (await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))), sluice.title.targets))).map((t) => JSON.stringify(t.on)).join(' ');
  const lastRun = await last.read(() => ({ level: sluice.level.id, last: sluice.run.last ?? null }));
  await last.page.keyboard.press('Enter');
  const again = await last.read(() => ({ shell: sluice.shell.state, level: sluice.level.id, time: sluice.game.time }));
  check('the last level cleared, with no curtain, has AGAIN and MENU and no NEXT, and Enter plays it again', lastRun.level === lastId && lastOn === '"again" "menu"' && again.shell === 'playing' && again.level === lastId && again.time < 0.3, `${lastOn}; ${JSON.stringify(again)}`);
  check('a level that says no curtain has no last screen: its run has no `last`, and its panel is the one it always was', built1.curtain === undefined && lastRun.last === null, JSON.stringify(lastRun));
  check('no errors on the last level', last.errors.length === 0, last.errors.join(' | '));
  await last.close();
}

console.log('-- the bonus levels on the title, on the real registry: by click, by key and by address, and a score is not a clock');
{
  const BONUS_IDS = (await import('../src/levels/index.js')).BONUS.map((l) => l.id);
  const first = BONUS_IDS[0];
  const last = BONUS_IDS.at(-1);
  // What the bonus grid says is open with nothing cleared: the first, and no other.
  const SHUT_BUT_FIRST = `true${',false'.repeat(BONUS_IDS.length - 1)}`;
  const waitShell = async (t, seconds) => {
    const until = (await t.read(() => sluice.shell.clock)) + seconds;
    while ((await t.read(() => sluice.shell.clock)) < until) await t.page.waitForTimeout(50);
  };
  const tool = await open({ mode: 'dry', title: true });
  const { page, read } = tool;
  await read(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => window.sluice);
  await page.waitForTimeout(300);
  const st = () => read(() => ({ shell: sluice.shell.state, level: sluice.level.id, section: sluice.section, chosen: sluice.title.chosen, focus: sluice.title.focus, top: sluice.title.top, time: sluice.game.time }));
  const targets = () => read(async () => (await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))), sluice.title.targets));
  const names = async () => (await targets()).map((t) => JSON.stringify(t.on)).join(' ');
  const clickAt = async (x, y) => {
    const box = await read(() => { const r = document.getElementById('frame').getBoundingClientRect(); return { x: r.x, y: r.y, k: r.width / 480 }; });
    await page.mouse.click(box.x + x * box.k, box.y + y * box.k);
    await new Promise((r) => setTimeout(r, 60));
  };
  const click = async (test) => {
    const t = (await targets()).find(test);
    if (t) await clickAt(t.x + t.w / 2, t.y + t.h / 2);
    return !!t;
  };
  const key = async (k) => (await page.keyboard.press(k), await page.waitForTimeout(60));
  // How many pixels of one colour the readouts hold in a box.
  const inks = (box, hex) => read(([box, hex]) => {
    const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const d = document.getElementById('hud').getContext('2d').getImageData(box.x, box.y, box.w, box.h).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) n += d[i] === rgb[0] && d[i + 1] === rgb[1] && d[i + 2] === rgb[2] && d[i + 3] === 255 ? 1 : 0;
    return n;
  }, [box, hex]);
  const RED = (await import('../src/palette.js')).C.red;
  // The vessel's share, set from the page: dry sensors read nought, so the part's sensor is written (with a first look to learn what a whole vessel holds).
  const share = (v) => read(async (v) => {
    const part = sluice.game.byId.vessel;
    const at = part.slot * 4;
    sluice.sensors[at] = 100;
    await new Promise((r) => setTimeout(r, 120));
    const whole = 100 / part.out;
    sluice.sensors[at] = v * whole;
    await new Promise((r) => setTimeout(r, 120));
    return part.out;
  }, v);

  let s = await st();
  check('the title opens on the main run with a button at the top right for the bonus levels, and the main run as it was: one chosen, the others shut', s.section === 'main' && s.shell === 'title' && s.level === 'one' && (await names()).endsWith('{"section":true}') && (await read(() => sluice.title.open)).join() === `true${',false'.repeat(LEVELS.length - 1)}`);
  const entry = (await targets()).find((t) => t.on.section);
  check('the button is at the top right, level with the settings entry and clear of the name and of every level button', entry.x + entry.w > 440 && entry.y < 10 && entry.y + entry.h < 50 && (await targets()).filter((t) => !t.on.section && t.x < entry.x + entry.w && entry.x < t.x + t.w && t.y < entry.y + entry.h && entry.y < t.y + t.h).length === 0, JSON.stringify(entry));
  await key('ArrowRight');
  s = await st();
  check('a level of the main run chosen (a shut one, as the title lets it be)', s.chosen === 1 && s.level === 'two');
  // The bonus grid, as the main run's: a button for each level of its first page, the arrow on when there are more than a page holds, the settings, the way back.
  const bonusPage = [...BONUS_IDS.slice(0, PER_PAGE).map((_, i) => `{"level":${i}}`), ...(BONUS_IDS.length > PER_PAGE ? ['{"page":1}'] : []), '{"settings":"open"}', '{"help":"open"}', '{"section":true}'].join(' ');
  check('a click on the button shows the bonus levels: a button for each of its first page, the first chosen, its level behind the title, the arrow on if there are more than a page, and a button back', (await click((t) => t.on.section)) && ((s = await st()), s.section === 'bonus' && s.chosen === 0 && s.level === first && s.shell === 'title') && (await names()) === bonusPage, `${JSON.stringify(s)} ${await names()}`);
  check('the first bonus level is open from the start, whatever the main run has cleared, and each after it is shut until the one before it is cleared', (await read(() => sluice.title.open)).join() === SHUT_BUT_FIRST && (await read(() => sluice.title.cleared)).every((c) => c === false), `${await read(() => sluice.title.open)}`);
  check('and a click on it again shows the main run as it was left: the second level chosen on the first page, its level behind the title', (await click((t) => t.on.section)) && ((s = await st()), s.section === 'main' && s.chosen === 1 && s.top === 0 && s.level === 'two'), JSON.stringify(s));
  await key('ArrowLeft');
  await key('ArrowUp');
  s = await st();
  check('Up from the top row of the grid puts the highlight on the button, and the level chosen stays', s.focus === 'section' && s.chosen === 0 && s.level === 'one', JSON.stringify(s));
  await key('ArrowRight');
  await key('ArrowLeft');
  s = await st();
  check('an arrow beside it does nothing', s.focus === 'section' && s.section === 'main' && s.shell === 'title');
  await key('Enter');
  s = await st();
  check('Enter on it shows the bonus levels, and the highlight stays on it for Enter to go back', s.section === 'bonus' && s.focus === 'section' && s.level === first && s.shell === 'title', JSON.stringify(s));
  await key('Space');
  s = await st();
  check('Space on it goes back to the main run', s.section === 'main' && s.focus === 'section' && s.level === 'one', JSON.stringify(s));
  await key('KeyB');
  check('B on the title does nothing, on the button too', (await st()).shell === 'title' && (await st()).section === 'main');
  await key('Enter');
  await key('ArrowDown');
  s = await st();
  check('Down from the button goes back to the grid, on the bonus levels', s.focus === 'grid' && s.section === 'bonus' && s.chosen === 0, JSON.stringify(s));
  await key('Enter');
  s = await st();
  check(`Enter on the first bonus level plays it (${first})`, s.shell === 'playing' && s.level === first && s.section === 'bonus', JSON.stringify(s));
  const scoreOne = await read(() => ({ score: sluice.score, level: sluice.level.id }));
  check('a level that is scored has a score now (nought with no liquid), and one that is not has none', scoreOne.score === 0 && (await read(() => sluice.use('one'))) === undefined && (await read(() => sluice.score)) === null && (await read(() => sluice.section)) === 'main');
  await read((id) => sluice.use(id), first);
  check('sluice.use plays a bonus level by its id, and shows its section', (await st()).level === first && (await st()).section === 'bonus');
  // Spilled water: the liquid is laid with a table of inlets (where drained water comes back) in every level but one that says `spilled: 'lost'`.
  check("a level that says `spilled: 'lost'` hands the liquid no table of inlets, so what drains is gone, and every other level does", (await read(() => sluice.kept.take().then((k) => k.sources.length))) === 0 && (await read(() => sluice.use('one') ?? sluice.kept.take().then((k) => k.sources.length))) > 0);
  await read((id) => sluice.use(id), first);
  await read(() => sluice.start());
  await tool.waitGame(0.3);
  // The readouts: WATER and its percentage, in the top row, where the score says so and nowhere else.
  const row = { x: 70, y: 5, w: 200, h: 9 };
  await share(0);
  const none = await inks(row, (await import('../src/palette.js')).C.sky);
  const water = await share(0.62);
  const some = await inks(row, (await import('../src/palette.js')).C.sky);
  check('in play the score follows the vessel (sluice.score) and the readouts say WATER and a percentage for it', Math.abs((await read(() => sluice.score)) - 0.62) < 1e-6 && Math.abs(water - 0.62) < 1e-6 && none > 0 && some !== none, `score ${await read(() => sluice.score)}, ${none} then ${some} pixels of the readout's colour`);
  await read(() => sluice.use('one'));
  await read(() => sluice.start());
  await tool.waitGame(0.3);
  const bare = await inks(row, (await import('../src/palette.js')).C.sky);
  check('a level that is not scored has no such readout: fewer pixels of its colour in the top row', bare < none, `${bare} against ${none}`);
  await read((id) => sluice.use(id), first);
  await read(() => sluice.start());

  // A run of the bonus level to its exit with a score: 0.8 is a silver, its best is that score, and there is no NEXT after the last bonus level.
  const winWith = async (v) => {
    await tool.waitGame(0.3);
    await share(v);
    const exit = await read(() => sluice.game.parts.find((p) => p.kind === 'exit'));
    await tool.teleport(exit.x + 4, exit.y + 10);
    await tool.waitFor(() => sluice.shell.state === 'cleared', 2);
    await waitShell(tool, SHELL.clearedHold + 0.2);
    return read(() => ({ run: { score: sluice.run.score, medal: sluice.run.medal, best: sluice.run.best, time: sluice.run.time, next: sluice.run.next, prev: sluice.run.prev.score }, best: sluice.save.best, raw: JSON.parse(localStorage.getItem('sluice.save.v2')).levels }));
  };
  let won = await winWith(0.8);
  check('a run that reaches the exit keeps its score, its medal by score (silver for 0.8) and that it is the best', Math.abs(won.run.score - 0.8) < 1e-6 && won.run.medal === 'silver' && won.run.best === true && won.run.next === null && won.run.prev === null, JSON.stringify(won.run));
  check('the save has the score and the clock together, version 2 still, and no other level touched', Math.abs(won.best.score - 0.8) < 1e-6 && won.best.time === won.run.time && Math.abs(won.raw[first].score - 0.8) < 1e-6 && Object.keys(won.raw).join() === first, JSON.stringify(won.raw[first]).slice(0, 100));
  check('the cleared panel offers AGAIN and MENU, and NEXT only where a bonus level comes after this one', (await names()) === (first === last ? '"again" "menu"' : '"next" "again" "menu"'), await names());
  await click((t) => t.on === 'again');
  won = await winWith(0.5);
  check('a lower score changes nothing: not the best, the score and the clock as they were', won.run.best === false && Math.abs(won.best.score - 0.8) < 1e-6 && won.run.medal === 'bronze' && won.raw[first].time === won.best.time, JSON.stringify(won.run));
  await click((t) => t.on === 'again');
  won = await winWith(0.95);
  check('a higher score is the new best, gold, and replaces it', won.run.best === true && won.run.medal === 'gold' && Math.abs(won.best.score - 0.95) < 1e-6 && Math.abs(won.run.prev - 0.8) < 1e-6, JSON.stringify(won.run));
  await click((t) => t.on === 'menu');
  await page.waitForTimeout(150);
  s = await st();
  check('MENU from a bonus level goes back to the bonus levels, that level chosen and reset behind the title', s.shell === 'title' && s.section === 'bonus' && s.level === first && s.chosen === 0 && s.time === 0, JSON.stringify(s));
  const button = (await targets()).find((t) => Number.isInteger(t.on.level));
  const box = { x: button.x + 2, y: button.y + 2, w: button.w - 4, h: button.h - 4 };
  check("the title's button for it shows the gold medal (a red ribbon is gold's alone) and the best score, where a main level shows its clock", (await inks(box, RED)) > 0);
  await click((t) => t.on.section);
  check('the main run is as it was: only the first level open, none cleared by a bonus level, and the main grid has no medal', (await read(() => sluice.title.open)).join() === `true${',false'.repeat(LEVELS.length - 1)}` && (await read(() => sluice.title.cleared)).every((c) => c === false) && (await st()).section === 'main');
  if (first !== last) {
    // NEXT from a bonus level is the next bonus level, never the main run, and the last of the section offers none.
    for (let i = 0; i < BONUS_IDS.length - 1; i++) {
      await read((id) => sluice.use(id), BONUS_IDS[i]);
      await read(() => sluice.start());
      await winWith(0.3);
      await click((t) => t.on === 'next');
      await page.waitForTimeout(150);
      s = await st();
      check(`NEXT from a bonus level (${BONUS_IDS[i]}) plays the bonus level after it (${BONUS_IDS[i + 1]})`, s.shell === 'playing' && s.level === BONUS_IDS[i + 1] && s.section === 'bonus', JSON.stringify(s));
    }
    await winWith(0.6);
    check(`and the cleared panel of the last bonus level (${last}) offers AGAIN and MENU and no NEXT`, (await names()) === '"again" "menu"', await names());
  }
  check('no errors with the bonus levels', tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();

  // By address: `?level=<bonus id>` opens the title on the bonus levels with that level chosen.
  const addressed = await open({ mode: 'dry', title: true, level: first });
  const at = await addressed.read(() => ({ section: sluice.section, shell: sluice.shell.state, level: sluice.level.id, chosen: sluice.title.chosen, open: sluice.title.open, levels: sluice.levels }));
  check('?level=<a bonus level> opens the title on the bonus levels with it chosen and open, and sluice.levels is still the main run', at.section === 'bonus' && at.shell === 'title' && at.level === first && at.chosen === 0 && at.open.join() === SHUT_BUT_FIRST && at.levels.length === LEVELS.length && !at.levels.includes(first), JSON.stringify(at));
  await addressed.page.keyboard.press('Enter');
  await addressed.waitGame(0.3);
  await addressed.page.keyboard.press('Escape');
  await addressed.page.keyboard.press('KeyQ');
  await addressed.page.waitForTimeout(150);
  const back = await addressed.read(() => ({ section: sluice.section, shell: sluice.shell.state, level: sluice.level.id }));
  check('MENU from it (Q on the pause) is the bonus levels again', back.section === 'bonus' && back.shell === 'title' && back.level === first, JSON.stringify(back));
  await addressed.close();
  const named = await open({ mode: 'dry', title: true, level: 'three' });
  check('?level=<a main level> opens the main run with it chosen and open, as it did', await named.read(() => sluice.section === 'main' && sluice.title.chosen === 2 && sluice.title.open[2] === true && sluice.title.open[1] === false));
  await named.close();
}

console.log("-- Sluice cleared: the last screen, the whole game's, in place of the panel");
{
  const waitShell = async (tool, seconds) => {
    const until = (await tool.read(() => sluice.shell.clock)) + seconds;
    while ((await tool.read(() => sluice.shell.clock)) < until) await tool.page.waitForTimeout(50);
  };
  const ids = LEVELS.map((l) => l.id).slice(0, -1);
  const built = Object.fromEntries(LEVELS.map((l) => [l.id, l.build()]));
  const talliesOf = (id, name) => built[id].parts.filter((p) => KINDS[p.kind]?.tally === name).length;
  const hasGolden = (id) => built[id].parts.some((p) => p.gold);
  // Sluice cleared from a save that holds the levels in `saved` (times of 70 and a little, one gem and one bloom each, gold for the first three).
  const played = async (saved) => {
    const tool = await open({ mode: 'dry', level: 'seventeen' });
    const levels = Object.fromEntries(saved.map((id, i) => [id, { time: 70 + i, gems: 1, blooms: 1, gold: i < 3 }]));
    await tool.read((rec) => localStorage.setItem('sluice.save.v2', rec), JSON.stringify({ v: 2, levels }));
    await tool.page.reload();
    await tool.page.waitForFunction(() => window.sluice);
    await tool.page.waitForTimeout(300);
    await tool.waitGame(0.3);
    const exit = await tool.read(() => sluice.game.parts.find((p) => p.kind === 'exit'));
    await tool.teleport(exit.x + 4, exit.y + 10);
    await tool.waitFor(() => sluice.shell.state === 'cleared', 2);
    await waitShell(tool, SHELL.clearedHold + 0.2);
    const got = await tool.read(() => ({ last: sluice.run.last ?? null, time: sluice.run.time, medal: sluice.run.medal, gems: sluice.run.gems, blooms: sluice.run.blooms }));
    const on = (await tool.read(async () => (await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))), sluice.title.targets))).map((t) => JSON.stringify(t.on)).join(' ');
    return { tool, got, on };
  };
  const expect = (saved, own) => {
    const mine = Object.fromEntries(saved.map((id, i) => [id, { time: 70 + i, gold: i < 3 }]));
    const sum = (f) => saved.reduce((n, id) => n + f(id, mine[id]), 0);
    return {
      time: sum((id, b) => b.time) + own.time,
      gems: sum((id) => Math.min(1, talliesOf(id, 'gems'))) + Math.min(own.gems, talliesOf('seventeen', 'gems')),
      blooms: sum((id) => Math.min(1, talliesOf(id, 'blooms'))) + Math.min(own.blooms, talliesOf('seventeen', 'blooms')),
      golden: sum((id, b) => (hasGolden(id) && b.gold ? 1 : 0)),
      medals: sum((id, b) => (medalFor(b.time, built[id].medals) === 'gold' ? 1 : 0)) + (own.medal === 'gold' ? 1 : 0),
      goldenOf: LEVELS.filter((l) => hasGolden(l.id)).length,
      gemsOf: LEVELS.reduce((n, l) => n + talliesOf(l.id, 'gems'), 0),
      bloomsOf: LEVELS.reduce((n, l) => n + talliesOf(l.id, 'blooms'), 0),
    };
  };
  const whole = await played(ids);
  const w = whole.got.last;
  const ew = expect(ids, whole.got);
  check('Sluice says a curtain, a whole point of the level', Number.isInteger(built.seventeen.curtain?.x) && Number.isInteger(built.seventeen.curtain?.y), JSON.stringify(built.seventeen.curtain));
  check(
    'Sluice cleared has a `last`, its sums the bests added up: all seventeen cleared, their clocks, medals, gems, golden gems and blooms',
    !!w && w.sum.of === 17 && w.sum.cleared === 17 && near(w.sum.time, ew.time, 1e-6) && w.gems.got === ew.gems && w.gems.of === ew.gemsOf && w.blooms.got === ew.blooms && w.blooms.of === ew.bloomsOf && w.golden.got === ew.golden && w.golden.of === ew.goldenOf && w.medals.got === ew.medals && w.medals.of === 17,
    `${JSON.stringify(w)} against ${JSON.stringify(ew)}`,
  );
  await whole.tool.page.keyboard.press('Enter');
  const replayed = await whole.tool.read(() => ({ s: sluice.shell.state, l: sluice.level.id, t: sluice.game.time }));
  check('its targets are AGAIN and MENU, and Enter plays Sluice again', whole.on === '"again" "menu"' && replayed.s === 'playing' && replayed.l === 'seventeen' && replayed.t < 0.3, `${whole.on}; ${JSON.stringify(replayed)}`);
  check('no errors on the last screen', whole.tool.errors.length === 0, whole.tool.errors.join(' | '));
  await whole.tool.close();

  // A save with one level missing says so, and sums the rest.
  const missing = ids.filter((id) => id !== 'five');
  const part = await played(missing);
  const p = part.got.last;
  const ep = expect(missing, part.got);
  check(
    'with one level never cleared, the last screen says 16 of 17 and sums the rest',
    !!p && p.sum.of === 17 && p.sum.cleared === 16 && near(p.sum.time, ep.time, 1e-6) && p.gems.got === ep.gems && p.blooms.got === ep.blooms && p.golden.got === ep.golden && p.medals.got === ep.medals,
    `${JSON.stringify(p)} against ${JSON.stringify(ep)}`,
  );
  check('and its buttons are the same two', part.on === '"again" "menu"', part.on);
  await part.tool.close();
}

console.log("-- Sluice cleared with its curtain: the climb, the list, SKIP, and the last screen at the end of it");
{
  const waitShell = async (tool, seconds) => {
    const until = (await tool.read(() => sluice.shell.clock)) + seconds;
    while ((await tool.read(() => sluice.shell.clock)) < until) await tool.page.waitForTimeout(50);
  };
  const point = levelById('seventeen').build().curtain;
  // The corner the climb ends at: the point's tile's middle less half the view of 480 by 270, held to the level (64 by 180 tiles, 512 by 1440 pixels).
  const END = { x: Math.max(0, Math.min(512 - 480, point.x * 8 + 4 - 240)), y: Math.max(0, Math.min(1440 - 270, point.y * 8 + 4 - 135)) };
  const targetsOf = (tool) => tool.read(async () => (await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))), sluice.title.targets));
  const clickAt = async (tool, x, y) => {
    const box = await tool.read(() => { const r = document.getElementById('frame').getBoundingClientRect(); return { x: r.x, y: r.y, k: r.width / 480 }; });
    await tool.page.mouse.click(box.x + x * box.k, box.y + y * box.k);
    await new Promise((r) => setTimeout(r, 50));
  };
  const clickOn = async (tool, on) => {
    const t = (await targetsOf(tool)).find((t) => t.on === on);
    if (t) await clickAt(tool, t.x + t.w / 2, t.y + t.h / 2);
    return !!t;
  };
  const toExit = async (tool) => {
    await tool.waitGame(0.3);
    const exit = await tool.read(() => sluice.game.parts.find((p) => p.kind === 'exit'));
    await tool.teleport(exit.x + 4, exit.y + 10);
  };
  const st = (tool) => tool.read(() => ({ shell: sluice.shell.state, level: sluice.level.id, time: sluice.game.time, curtain: sluice.curtain ?? null, cx: sluice.camera.x, cy: sluice.camera.y, py: sluice.game.player.y }));
  const onPlayer = (s) => Math.abs(s.cy - (s.py + 7 - 135)) < 120 && s.cy > END.y + 300;
  // How many pixels of the list's colour for this run's line (yellow) are in the middle of the column.
  const lit = (tool) => tool.read(async () => {
    const { C } = await import('/src/palette.js');
    const want = [1, 3, 5].map((i) => parseInt(C.yellow.slice(i, i + 2), 16));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const d = document.getElementById('hud').getContext('2d').getImageData(296, 121, 184, 30).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] === want[0] && d[i + 1] === want[1] && d[i + 2] === want[2] && d[i + 3] === 255) n++;
    return n;
  });

  // The whole climb, at four times speed: in the curtain at the win with the save made, the view going up and never back, ending by itself.
  {
    const tool = await open({ mode: 'dry', level: 'seventeen', curtain: true, speed: 4 });
    await toExit(tool);
    await tool.waitFor(() => sluice.shell.state === 'curtain', 2);
    const first = await st(tool);
    const kept = await tool.read(() => ({ best: sluice.best.time, run: sluice.run.time, last: !!sluice.run.last, body: document.body.dataset.shell }));
    check('Sluice cleared with the curtain on is in the curtain, with the save already made, the last screen\'s figures worked out and the body told', first.shell === 'curtain' && first.curtain?.t >= 0 && kept.best !== null && kept.best === kept.run && kept.last === true && kept.body === 'curtain', JSON.stringify({ ...first, ...kept }));
    const seen = [];
    for (let i = 0; i < 400; i++) {
      const s = await st(tool);
      seen.push(s);
      if (s.shell === 'cleared') break;
      await tool.page.waitForTimeout(60);
    }
    const inCurtain = seen.filter((s) => s.shell === 'curtain');
    const ys = [first, ...inCurtain].map((s) => s.cy);
    const ts = inCurtain.map((s) => s.curtain.t);
    const mid = inCurtain.find((s) => s.curtain.t > s.curtain.of / 2);
    check('the view goes from the foot up and never back, and the curtain\'s clock only rises', ys.every((y, i) => i === 0 || y <= ys[i - 1] + 1e-6) && ys[0] - ys.at(-1) > 1000 && ts.every((t, i) => i === 0 || t >= ts[i - 1]) && ts.length > 5, `${ys[0].toFixed(0)} to ${ys.at(-1).toFixed(0)} in ${ts.length} looks`);
    check('and it is half way along at half the time, more or less (the climb is eased)', !!mid && mid.cy < first.cy - 300 && mid.cy > END.y + 100, mid ? `${mid.cy.toFixed(0)} of ${first.cy.toFixed(0)} to ${END.y}` : 'no look past half');
    const lastLook = await st(tool);
    check('it ends in the cleared screen by itself, with this run\'s last screen up and the view at the end', lastLook.shell === 'cleared' && lastLook.curtain && near(lastLook.cx, END.x, 0.01) && near(lastLook.cy, END.y, 0.01) && (await tool.read(() => !!sluice.run.last)), JSON.stringify(lastLook));
    await tool.page.waitForTimeout(250);
    await waitShell(tool, 1);
    const later = await st(tool);
    check('and a second later the view is still at the end, not eased back to the player', later.shell === 'cleared' && near(later.cx, END.x, 0.01) && near(later.cy, END.y, 0.01) && later.curtain?.t === later.curtain?.of, JSON.stringify(later));
    check('its buttons are AGAIN and MENU', (await targetsOf(tool)).map((t) => JSON.stringify(t.on)).join(' ') === '"again" "menu"');
    check('a click on AGAIN begins Sluice on the player, with no corner in hand', (await clickOn(tool, 'again')) && (await (async () => { await tool.page.waitForTimeout(150); const s = await st(tool); return s.shell === 'playing' && s.level === 'seventeen' && s.time < 3 && s.curtain === null && onPlayer(s); })()), JSON.stringify(await st(tool)));
    check('no errors in the climb', tool.errors.length === 0, tool.errors.join(' | '));
    await tool.close();
  }

  // The list: this run's line, lit in the middle of the column at the end of the climb (a second tool, stopped there).
  {
    const tool = await open({ mode: 'dry', level: 'seventeen', curtain: true, speed: 4 });
    await toExit(tool);
    await tool.waitFor(() => sluice.shell.state === 'curtain', 2);
    await tool.waitFor(() => sluice.curtain.t > sluice.curtain.of - 1, 60);
    await tool.page.waitForTimeout(100);
    const lines = await lit(tool);
    check('at the end of the climb the list\'s last line, this run\'s, is lit in the middle of its column', lines > 0, `${lines} lit pixels`);
    await tool.close();
  }

  // SKIP, at real speed: nothing before the hold, then each key and a click on its target; a click on nothing does nothing.
  {
    const tool = await open({ mode: 'dry', level: 'seventeen', curtain: true });
    await toExit(tool);
    await tool.waitFor(() => sluice.shell.state === 'curtain', 2);
    await tool.page.keyboard.press('Enter');
    await tool.page.keyboard.press('Space');
    await tool.page.keyboard.press('Escape');
    let s = await tool.read(() => ({ shell: sluice.shell.state, since: sluice.shell.since }));
    check('nothing skips the curtain before it has stood the hold', s.shell === 'curtain' && s.since < SHELL.clearedHold, JSON.stringify(s));
    check('and there is no SKIP to click yet', (await targetsOf(tool)).length === 0);
    await waitShell(tool, SHELL.clearedHold + 0.2);
    await clickAt(tool, 60, 135);
    check('a click on nothing does nothing', (await st(tool)).shell === 'curtain');
    await tool.page.keyboard.press('Enter');
    await tool.page.waitForTimeout(150);
    s = await st(tool);
    check('then Enter skips: cleared at once with the view at the end and the last screen up', s.shell === 'cleared' && near(s.cx, END.x, 0.01) && near(s.cy, END.y, 0.01) && (await tool.read(() => !!sluice.run.last)), JSON.stringify(s));
    check('MENU on it goes to the title, Sluice left chosen and reset', (await waitShell(tool, SHELL.clearedHold + 0.2), await clickOn(tool, 'menu')) && ((s = await st(tool)), s.shell === 'title' && s.level === 'seventeen' && s.time === 0 && s.curtain === null), JSON.stringify(s));
    check('no errors in the skip by key', tool.errors.length === 0, tool.errors.join(' | '));
    await tool.close();
  }
  {
    const tool = await open({ mode: 'dry', level: 'seventeen', curtain: true });
    await toExit(tool);
    await tool.waitFor(() => sluice.shell.state === 'curtain', 2);
    await waitShell(tool, SHELL.clearedHold + 0.2);
    const skip = (await targetsOf(tool)).map((t) => t.on).join();
    check('once the hold has gone SKIP is the one thing to press', skip === 'skip', skip);
    const t = (await targetsOf(tool))[0];
    check('and a click on it skips the curtain as the keys do', (await clickAt(tool, t.x + t.w / 2, t.y + t.h / 2), await tool.page.waitForTimeout(150), (await st(tool)).shell === 'cleared') && near((await st(tool)).cy, END.y, 0.01));
    check('no errors in the skip by click', tool.errors.length === 0, tool.errors.join(' | '));
    await tool.close();
  }
  // A bare restart in the middle of the curtain (the test API's, and a kept state put back) leaves it for play, on the player.
  {
    const tool = await open({ mode: 'dry', level: 'seventeen', curtain: true, speed: 4 });
    await toExit(tool);
    await tool.waitFor(() => sluice.shell.state === 'curtain', 2);
    await tool.waitGame(2);
    await tool.read(() => sluice.restart());
    await tool.page.waitForTimeout(150);
    const s = await st(tool);
    check('a bare restart in the middle of the curtain puts the game back to play on the player, with no corner in hand', s.shell === 'playing' && s.time < 3 && s.curtain === null && onPlayer(s) && (await tool.read(() => document.body.dataset.shell)) === 'playing', JSON.stringify(s));
    check('no errors on a restart in the curtain', tool.errors.length === 0, tool.errors.join(' | '));
    await tool.close();
  }
  // Without it (the tools' way, `curtain=0` in their address), Sluice cleared is the last screen at once, the view on the player.
  {
    const tool = await open({ mode: 'dry', level: 'seventeen' });
    await toExit(tool);
    await tool.waitFor(() => sluice.shell.state === 'cleared', 2);
    const s = await st(tool);
    check('with no curtain asked for, Sluice cleared is on the last screen at once, the view on the player', s.shell === 'cleared' && s.curtain === null && (await tool.read(() => !!sluice.run.last)) && onPlayer(s), JSON.stringify(s));
    check('no errors with no curtain', tool.errors.length === 0, tool.errors.join(' | '));
    await tool.close();
  }
}

console.log('-- the real registry: seventeen levels, three pages, the last shut until the one before it is cleared');
{
  const ids = LEVELS.map((l) => l.id);
  const pages = Math.ceil(LEVELS.length / PER_PAGE);
  check('the registry ends with Sluice, level seventeen, on a third page of six to a page', ids.at(-1) === 'seventeen' && ids.at(-2) === 'sixteen' && ids.length === 17 && pages === 3 && Math.floor((ids.length - 1) / PER_PAGE) === 2, `${ids.length} levels, ${pages} pages, the last "${ids.at(-1)}"`);
  const tool = await open({ mode: 'dry', title: true });
  const { page, read } = tool;
  const cleared = (list) => JSON.stringify({ v: 2, levels: Object.fromEntries(list.map((id) => [id, { time: 70, gems: 1, blooms: 0, gold: false }])) });
  const opens = async (list) => {
    await read((rec) => localStorage.setItem('sluice.save.v2', rec), cleared(list));
    await page.reload();
    await page.waitForFunction(() => window.sluice);
    await page.waitForTimeout(300);
    return read(() => sluice.title.open.slice());
  };
  const none = await opens([]);
  check('with no record only the first of the seventeen is open', none.length === 17 && none[0] === true && none.slice(1).every((o) => o === false), none.join());
  const to15 = await opens(ids.slice(0, 15));
  check('with fifteen cleared, Reservoir is open and Sluice is shut', to15[15] === true && to15[16] === false, to15.slice(14).join());
  const to16 = await opens(ids.slice(0, 16));
  check('with Reservoir cleared, Sluice is open', to16[16] === true && to16.every((o) => o === true), to16.slice(14).join());
  const named = await open({ mode: 'dry', level: 'seventeen' });
  check('and a shut Sluice named in the address is played, for the tools', (await named.read(() => sluice.level.id)) === 'seventeen', '');
  await named.close();
  check('no errors on the registry', tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}

console.log('-- the five controls');
{
  const tool = await open({ mode: 'dry' });
  const { page, read } = tool;
  const held = (control) => read((control) => sluice.held[control] === true, control);
  await page.waitForTimeout(300);
  const said = [];
  for (const [key, control] of [['ArrowDown', 'down'], ['KeyS', 'down']]) {
    await page.keyboard.down(key);
    const down = await held(control);
    await page.keyboard.up(key);
    said.push(`${key} ${down ? 'held' : 'not held'} then ${(await held(control)) ? 'held' : 'let go'}`);
  }
  check('the down arrow and S hold down, and letting go lets go of it', said.every((s) => s.endsWith('held then let go') && !s.includes('not')), said.join('; '));
  const kept = [];
  for (const key of ['KeyX', 'ShiftLeft', 'ShiftRight']) {
    await page.keyboard.down(key);
    kept.push(`${key} ${JSON.stringify(await read(() => Object.keys(sluice.held).filter((k) => sluice.held[k])))}`);
    await page.keyboard.up(key);
  }
  check('X and either Shift hold the placing control, and nothing else', kept.every((k) => k.endsWith('["place"]')), kept.join('; '));
  check('and letting go of them lets go of it', !(await held('place')));
  check('the controls are left, right, jet, down and place, and no more', Object.keys(await read(() => sluice.held)).join() === 'left,right,jet,down,place');
  await tool.hold({ place: true });
  const byPlace = await held('place');
  await tool.hold({ place: false });
  check('sluice.hold({ place }) holds it and lets it go', byPlace && !(await held('place')));
  await tool.hold({ down: true });
  const byHold = await held('down');
  await tool.hold({ down: false });
  check('sluice.hold({ down }) holds it and lets it go', byHold && !(await held('down')));
  check('a key for down does nothing to the shell while playing', (await read(() => sluice.shell.state)) === 'playing');
  const unwanted = !(await page.locator('[data-hold="down"]').isVisible()) && !(await page.locator('[data-hold="place"]').isVisible());
  await read(() => {
    for (const name of ['down', 'place']) Object.defineProperty(sluice.game.wants, name, { get: () => true, set() {}, configurable: true, enumerable: true });
  });
  await page.waitForTimeout(300);
  check('on a desk the down button and the placing control\'s are not shown, wanted or not', unwanted && !(await page.locator('[data-hold="down"]').isVisible()) && !(await page.locator('[data-hold="place"]').isVisible()));
  check('there is no button for a control the game no longer has', (await page.locator('[data-hold="freeze"], #freeze').count()) === 0);
  check('no errors with the controls', tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}

console.log('-- on a phone');
{
  const phone = await open({ mode: 'dry', title: true, viewport: { width: 844, height: 390 }, context: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } });
  const { page, read } = phone;
  const shell = () => read(() => sluice.shell.state);
  await page.waitForTimeout(800);
  check('the title shows on a phone', (await shell()) === 'title');
  if (shots) await phone.shot(`${shots}/title-phone.png`);
  // A tap on something the readouts drew, at its middle, found on the frame every layer fills.
  const tapOn = async (test) => {
    const at = await read(async (src) => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const t = sluice.title.targets.find(new Function('t', `return (${src})(t)`));
      const box = document.getElementById('frame').getBoundingClientRect();
      return t && { x: box.left + ((t.x + t.w / 2) / 480) * box.width, y: box.top + ((t.y + t.h / 2) / 270) * box.height };
    }, test.toString());
    if (at) await page.touchscreen.tap(at.x, at.y);
    return !!at;
  };
  await page.touchscreen.tap(422, 40);
  check('a touch on the name does not start play', (await shell()) === 'title');
  check("a touch on level one's button starts play", (await tapOn((t) => t.on.level === 0)) && (await shell()) === 'playing');
  const box = await page.locator('[data-tap="pause"]').boundingBox();
  check('the pause button sits in the top right', box && box.x > 844 / 2 && box.y < 390 / 3, JSON.stringify(box));
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  check('the pause button pauses', (await shell()) === 'paused');
  if (shots) await phone.shot(`${shots}/pause-phone.png`);
  const full = await read(async () => (await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))), sluice.title.targets.some((t) => t.on === 'full')));
  check('the pause has a FULLSCREEN button, and the page none of its own', full && (await page.locator('[data-tap="full"]').count()) === 0);
  await page.touchscreen.tap(422, 380);
  check('a touch on nothing on the pause does not go on', (await shell()) === 'paused');
  check('a touch on RESUME goes on', (await tapOn((t) => t.on === 'resume')) && (await shell()) === 'playing');
  // The down burn's button: hidden until the game wants it, in the space kept for it over the jet,
  // and held like the others.
  const down = page.locator('[data-hold="down"]');
  const want = (on) => read((on) => (on ? Object.defineProperty(sluice.game.wants, 'down', { get: () => true, set() {}, configurable: true, enumerable: true }) : (delete sluice.game.wants.down, (sluice.game.wants.down = false))), on);
  const hidden = !(await down.isVisible());
  await want(true);
  await page.waitForTimeout(300);
  const dbox = await down.boundingBox();
  const jbox = await page.locator('[data-hold="jet"]').boundingBox();
  const middle = (b) => [b.x + b.width / 2, b.y + b.height / 2];
  const apart = dbox && jbox && Math.hypot(middle(dbox)[0] - middle(jbox)[0], middle(dbox)[1] - middle(jbox)[1]) > (dbox.width + jbox.width) / 2;
  check('the down button is hidden until the game wants it, then shown over the jet, clear of it', hidden && (await down.isVisible()) && apart && Math.abs(middle(dbox)[0] - middle(jbox)[0]) < 1 && middle(dbox)[1] < middle(jbox)[1], JSON.stringify({ dbox, jbox }));
  await page.mouse.move(...middle(dbox));
  await page.mouse.down();
  const pressed = await read(() => sluice.held.down === true);
  await page.mouse.up();
  const lifted = await read(() => sluice.held.down !== true);
  // Under a thumb the burn keeps its button wanted (so that it is not let go of as the last of the ice
  // melts); with the thumb lifted and nothing to burn, it is hidden.
  await page.mouse.down();
  // The game must see the press, which is what keeps the burn wanted: waited for, not timed. Then the
  // want is the game's own again, left as it stood and never written false here: the page lets go of
  // a button it hides, so a false written between two steps of the game, which the game never does
  // while it burns, let go of the thumb on a slow machine (the full check, 2026-11-18). Two steps on,
  // what is wanted is what the game worked out.
  const burning = await page.waitForFunction(() => sluice.game.player.burning === true, null, { timeout: 5000 }).then(() => true, () => false);
  const at = await read(() => (Object.defineProperty(sluice.game.wants, 'down', { value: true, writable: true, configurable: true, enumerable: true }), sluice.game.time));
  await page.waitForFunction((at) => sluice.game.time > at + 0.05, at, { timeout: 5000 }).catch(() => {});
  const under = await read(() => [sluice.held.down, sluice.game.wants.down, sluice.game.player.burning, sluice.game.player.fuel, sluice.game.player.onGround]);
  const kept = burning && (await down.isVisible()) && under[0] === true && under[1] === true && under[2] === true;
  await page.mouse.up();
  await want(false);
  await page.waitForTimeout(300);
  const gone = !(await down.isVisible()) && (await read(() => sluice.held.down !== true));
  check('held, it holds down and stays shown while it burns; lifted, it lets go and is hidden when nothing wants it', pressed && lifted && kept && gone, `${pressed} ${lifted} ${kept} ${gone}; under the thumb: ${JSON.stringify(under)}`);
  // The placing control's button: hidden until the game wants it, beside the jet, clear of it and of the down burn's, and held like the others.
  const place = page.locator('[data-hold="place"]');
  const wantPlace = (on) => read((on) => (on ? Object.defineProperty(sluice.game.wants, 'place', { get: () => true, set() {}, configurable: true, enumerable: true }) : (delete sluice.game.wants.place, (sluice.game.wants.place = false))), on);
  const placeHidden = !(await place.isVisible());
  await wantPlace(true);
  await want(true);
  await page.waitForTimeout(300);
  const pbox = await place.boundingBox();
  const dbox2 = await down.boundingBox();
  const jbox2 = await page.locator('[data-hold="jet"]').boundingBox();
  const clear = (a, b) => a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
  check('the placing control\'s button is hidden until the game wants it, then shown beside the jet, clear of it and of the down burn', placeHidden && (await place.isVisible()) && clear(pbox, jbox2) && clear(pbox, dbox2) && pbox.x + pbox.width < jbox2.x && Math.abs(middle(pbox)[1] - middle(jbox2)[1]) < 1, JSON.stringify({ pbox, jbox2, dbox2 }));
  await page.mouse.move(...middle(pbox));
  await page.mouse.down();
  const placed = await read(() => sluice.held.place === true);
  await page.mouse.up();
  const placeLifted = await read(() => sluice.held.place !== true);
  await wantPlace(false);
  await want(false);
  await page.waitForTimeout(300);
  check('held, it holds the placing control; lifted, it lets go; and it is hidden when the game no longer wants it', placed && placeLifted && !(await place.isVisible()), `${placed} ${placeLifted}`);
  await want(true);
  await wantPlace(true);
  check('a restart is a game that wants nothing', await read(() => (sluice.restart(), sluice.game.wants.down === false && sluice.game.wants.place === false)));
  const manifest = await read(async () => {
    const link = document.querySelector('link[rel=manifest]');
    const m = link && (await (await fetch(link.href)).json());
    return m && { name: m.name, display: m.display, orientation: m.orientation, icons: m.icons?.length };
  });
  check('a web manifest says how to stand on a home screen', manifest?.display === 'fullscreen' && manifest.orientation === 'landscape' && manifest.icons > 0, JSON.stringify(manifest));

  if (shots) {
    // A best run to race, made by walking and stepping into the exit, then a picture of each screen.
    const exit = await read(() => sluice.game.parts.find((p) => p.kind === 'exit'));
    await phone.hold({ right: true });
    await phone.waitGame(2);
    await phone.hold({ right: false });
    await phone.teleport(exit.x + 4, exit.y + 10);
    await phone.waitFor(() => sluice.shell.state === 'cleared', 2);
    await page.waitForTimeout(2200);
    await phone.shot(`${shots}/cleared-phone.png`);
    await tapOn((t) => t.on === 'again');
    await phone.waitGame(1.4);
    await phone.shot(`${shots}/ghost-phone.png`);
  }
  check('no errors on the phone', phone.errors.length === 0, phone.errors.join(' | '));
  await phone.close();
}

console.log(failed ? `\n${failed} FAILED` : '\nall held');
process.exit(failed ? 1 : 0);
