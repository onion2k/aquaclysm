// The session around the game: whether it is on its title, being played, paused or cleared,
// which level is chosen, what a key or a touch means in each, the medals and splits a run is
// judged by, what deserves a buzz on a phone, and the governor that picks how much the post
// pass is asked to do. No page and no game rule lives here: it runs in Node, and
// `src/main.js` does what it says. The medals are the level's, and what a part's event buzzes
// for is said by its kind's effect, in `src/effects/`.
import { EFFECTS } from './effects/index.js';
import { openScreen, screenKey, screenTouch } from './settings-screen.js';
import { openHelp, helpKey, helpPad, helpTouch } from './help-screen.js';
import { PAGES as STORY_PAGES } from './story.js';
import { openComic, comicKey, comicPad, comicTouch } from './comic.js';

export const SHELL = {
  // How long the cleared screen stands before its buttons or keys are taken, in
  // seconds of the shell's own clock: a player still holding the jet as they reach the exit
  // must not throw the screen away before they have seen it.
  clearedHold: 1.4,
  // How long a split stays on the readouts after it is made, in seconds of the game's clock.
  splitShown: 3.5,
  // What a phone is asked to buzz for, in milliseconds on, off, on. Short, and only for what
  // the player did: a buzz for everything is a buzz for nothing. These are the player's and the
  // run's; a part's are said in its effect.
  buzz: {
    fuelOut: [30],
    win: [30, 50, 30, 50, 90],
  },
  // A landing buzzes only when it was hard, by the speed the game gives with it.
  hardLanding: 200,
  // The title shows the levels as big buttons in a grid this many across and this many down, on a
  // phone as on a desk: more levels than fill it and it is paged, turned by its arrows.
  columns: 2,
  rows: 3,
};
// How many levels one page of the title's grid holds.
export const PER_PAGE = SHELL.columns * SHELL.rows;

const isTime = (t) => typeof t === 'number' && Number.isFinite(t) && t > 0;

// Which levels have been cleared and which are open, from each level's best as the saved record
// keeps it, in the levels' order. A level with a best clock has been cleared, since a clock is
// only ever kept for a run that reached the exit, so this needs nothing in the record beyond what
// was always there and every record already written says it. A level is open once the one
// before it has been cleared, and the first always is.
export function progress(bests = []) {
  const cleared = bests.map((b) => isTime(b?.time));
  return cleared.map((c, i) => ({ cleared: c, open: i === 0 || cleared[i - 1] }));
}

// The four marks a level is played for: every gem, every bloom, the golden gem and a gold medal,
// each true once got, false while still to get, and null where the level has none of it to get
// (no gems, no sprouts, no golden gem, no gold medal on its ladder). `best` is a best or a run,
// `{ time, gems, blooms, gold }`; `totals` how many gems and blooms the level has; `medals` its
// ladder; `golden` whether it has a golden gem at all.
export function marksOf(best, totals = {}, medals = [], golden = false) {
  const of = (got, total) => (Number.isInteger(total) && total > 0 ? Number.isInteger(got) && got >= total : null);
  const hasGold = ladder(medals).some((m) => m.name === 'gold');
  return {
    gems: of(best?.gems, totals.gems),
    blooms: of(best?.blooms, totals.blooms),
    gold: golden ? best?.gold === true : null,
    medal: hasGold ? medalFor(best?.time, medals) === 'gold' : null,
  };
}

// The marks a run added to a level's record: those it got that the best before it had not.
export function marksAdded(before, after) {
  return Object.fromEntries(Object.keys(after).map((k) => [k, after[k] === true && before?.[k] !== true]));
}

// A level's medals by score, as its `score` gives them: `[{ name, score }, ...]`, best first, each the share of its measured part a run has to
// reach. A score is a number from 0 to 1, and anything else earns nothing.
const isScore = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1;
export function medalForScore(score, medals) {
  if (!isScore(score) || !Array.isArray(medals)) return null;
  for (const m of medals) if (m && typeof m.name === 'string' && isScore(m.score) && score >= m.score) return m.name;
  return null;
}

// A level's medals, as its `build()` gives them: `[{ name, time }, ...]`, best first, each the
// clock a run has to beat for it. A level without them has none to win.
const ladder = (medals) => (Array.isArray(medals) ? medals.filter((m) => m && typeof m.name === 'string' && isTime(m.time)) : []);

// The medal a clock earns against a level's medals, or null: 'gold', 'silver' or 'bronze'.
export function medalFor(time, medals) {
  if (!isTime(time)) return null;
  for (const m of ladder(medals)) if (time <= m.time) return m.name;
  return null;
}

// The next medal up from this clock and how far off it is, or null when there is none better.
export function nextMedal(time, medals) {
  if (!isTime(time)) return null;
  // The list is best first, so the nearest better medal is the last one the clock missed.
  const missed = ladder(medals).filter((m) => time > m.time);
  const next = missed.length ? missed[missed.length - 1] : null;
  return next ? { name: next.name, time: next.time, off: time - next.time } : null;
}

// The splits of one run: the game's clock the first time each of a level's splits is seen. A
// level's splits are its own (`splits` in what its `build()` gives back), each `{ event, id, say }`:
// the event, the part it must come from, and what the readouts call it.
export function createSplits(list = []) {
  const times = list.map(() => null);
  return {
    times,
    // Told of every event with the game's clock. Says which split it made, or -1.
    note(e, time) {
      const i = list.findIndex((s) => s.event === e.type && s.id === e.id);
      if (i < 0 || times[i] !== null || !isTime(time)) return -1;
      times[i] = time;
      return i;
    },
  };
}

// How far ahead (negative) or behind (positive) a split is against the best run's, or null
// when either is missing.
export function splitDelta(times, best, i) {
  if (!Array.isArray(times) || !Array.isArray(best) || !isTime(times[i]) || !isTime(best[i])) return null;
  return times[i] - best[i];
}

// What every event buzzes for: each kind's, said in its effect, and the player's and the run's.
const BUZZ = { ...Object.assign({}, ...Object.values(EFFECTS).map((e) => e.buzz ?? {})), ...SHELL.buzz };

// What a phone buzzes for an event, as a pattern for `navigator.vibrate`, or null.
export function buzzFor(e) {
  if (!e) return null;
  if (e.type === 'land') return e.speed > SHELL.hardLanding ? [12] : null;
  return Object.hasOwn(BUZZ, e.type) ? BUZZ[e.type] : null;
}

// Keys that are held with others or belong to the browser, and so never mean "any key".
const QUIET = /^(Shift|Control|Alt|Meta|OS|Tab|CapsLock|F\d+|Audio|Media|Launch|Browser|PrintScreen|ContextMenu)/;

// The keys that move the title's highlight about its grid, by how many places each moves it: a
// column across, a row up or down. The keys that play, and that go on from the cleared screen.
const UPS = new Set(['ArrowUp', 'KeyW']);
const DOWNS = new Set(['ArrowDown', 'KeyS']);
const MOVES = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1, ArrowUp: -SHELL.columns, KeyW: -SHELL.columns, ArrowDown: SHELL.columns, KeyS: SHELL.columns };
const PLAY = new Set(['Enter', 'NumpadEnter', 'Space']);
// The keys that skip the curtain, the ending's climb: and no others, a control pressed again a moment after
// the win is not a wish to lose it.
const SKIP = new Set(['Enter', 'NumpadEnter', 'Space', 'Escape']);
const ONWARD = new Set(['Enter', 'NumpadEnter', 'Space', 'KeyN']);
// The pause's keys: these go on, R starts again, Q goes back to the menu.
const RESUME = new Set(['Escape', 'KeyP', 'Enter', 'NumpadEnter']);
// A pad's d-pad as the arrow keys, and A as Enter, where a screen is worked as keys work it.
const PAD_MOVES = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
const PAD_KEYS = { ...PAD_MOVES, a: 'Enter' };

// The state of the session. `clock` counts the fixed steps the shell has been told of, in
// seconds, whatever the state, and `since` the same since the state last changed: the
// screens are animated from them, never from the wall clock. `levels` is how many levels
// there are, and `chosen` the place of the one being played, or to be, in their order.
// The title has two sections, the main run and the bonus levels (`bonus` is `{ levels, chosen, open }`, none for a shell told
// nothing of one, and `section` the one shown): each keeps its own count, chosen level, open list and page, and `levels`, `chosen`,
// `open` and `top` of the shell are those of the section shown. `focus` is 'grid' or 'section', where a key's highlight is on the title.
// `open` says which levels may be started from the title, one true or false for each level in
// their order (all of them if not said); `top` is the first level of the page of the title's grid
// that is shown. `coarse` says the pointer is a thumb: the settings screen then shows no controls
// until a key has been pressed.
//
// Every screen is worked by its buttons alone: a touch or a click that is not on one does nothing,
// and on the title a key that is not one of its own does nothing.
export function createShell(state = 'title', levels = 1, chosen = 0, open = null, coarse = false, bonus = null, section = 'main') {
  const to = (next) => {
    s.state = next;
    s.since = 0;
    s.settings = null;
    s.help = null;
    s.comic = null;
    s.focus = 'grid';
    return true;
  };
  const made = (n, at, list) => ({ levels: Math.max(1, n), chosen: at, open: Array.isArray(list) ? [...list] : null, top: 0 });
  const sections = { main: made(levels, chosen, open) };
  if (bonus && Number.isInteger(bonus.levels) && bonus.levels > 0) sections.bonus = made(bonus.levels, bonus.chosen ?? 0, bonus.open);
  const now = () => sections[s.section];
  // Shows the page the chosen level is on, in the section shown or the one given.
  const follow = (at = now()) => {
    at.top = Math.max(0, Math.min(Math.floor((at.levels - 1) / PER_PAGE) * PER_PAGE, Math.floor(at.chosen / PER_PAGE) * PER_PAGE));
  };
  // The first level of the last page.
  const most = () => Math.floor((s.levels - 1) / PER_PAGE) * PER_PAGE;
  // Whether there is a next level and it is open, for the cleared screen's NEXT.
  const nextOpen = () => s.onward && s.isOpen(s.chosen + 1);
  // What the cleared screen's first button does: on to the next level, or, on the last, again.
  // With the next level shut, it does nothing.
  const first = () => (!s.ready ? null : s.onward ? (nextOpen() ? 'onward' : null) : 'again');
  // What a key asks for. The settings screen is told of every key, a Shift too, since one may be
  // given to a control.
  const answer = (code) => {
    if (s.comic) return comicKey(s.comic, code);
    if (s.help) return helpKey(s.help, code);
    if (s.settings) return screenKey(s.settings, code);
    if (QUIET.test(code)) return null;
    if (code === 'KeyO' && (s.state === 'title' || s.state === 'paused')) return 'settings';
    if (code === 'KeyH' && (s.state === 'title' || s.state === 'paused')) return 'help';
    if (code === 'KeyH' && s.state === 'playing') return 'hint';
    if (code === 'KeyT' && s.state === 'title') return s.gallery.length ? 'story' : null;
    if (code === 'KeyM') return 'mute';
    if (code === 'KeyF') return 'fullscreen';
    if (s.state === 'title') {
      // On the section's button an arrow beside it does nothing, Down goes back to the grid, and Enter or Space switches.
      if (s.focus === 'section') return DOWNS.has(code) ? { focus: 'grid' } : PLAY.has(code) ? 'section' : null;
      // Up from the grid's top row goes to the section's button, where there is one.
      if (UPS.has(code) && s.hasBonus && s.chosen < SHELL.columns) return { focus: 'section' };
      if (Object.hasOwn(MOVES, code)) {
        const to = s.chosen + MOVES[code];
        return to >= 0 && to < s.levels ? { choose: to } : null;
      }
      if (PLAY.has(code)) return s.isOpen(s.chosen) ? 'start' : 'shut';
      return null;
    }
    if (s.state === 'paused') return RESUME.has(code) ? 'resume' : code === 'KeyR' ? 'restart' : code === 'KeyQ' ? 'menu' : null;
    if (s.state === 'curtain') return s.ready && SKIP.has(code) ? 'skip' : null;
    if (s.state === 'cleared') {
      if (!s.ready) return null;
      if (ONWARD.has(code)) return first();
      if (code === 'KeyR') return 'again';
      if (code === 'Escape') return 'menu';
      return null;
    }
    if (code === 'Escape' || code === 'KeyP') return 'pause';
    if (code === 'KeyB') return 'note';
    return code === 'KeyR' ? 'restart' : null;
  };
  const s = {
    state,
    clock: 0,
    since: 0,
    // The section shown, and where a key's highlight is: on the grid's levels or on the section's button.
    section: sections[section] ? section : 'main',
    focus: 'grid',
    // The section shown's own count, chosen level, open list and page.
    get levels() {
      return now().levels;
    },
    get chosen() {
      return now().chosen;
    },
    set chosen(v) {
      now().chosen = v;
    },
    get open() {
      return now().open;
    },
    set open(v) {
      now().open = Array.isArray(v) ? [...v] : null;
    },
    get top() {
      return now().top;
    },
    set top(v) {
      now().top = v;
    },
    // Whether there is a bonus section to switch to.
    get hasBonus() {
      return !!sections.bonus;
    },
    // Sets the open list of a section by its name, whichever is shown.
    setOpen(name, list) {
      if (sections[name]) sections[name].open = Array.isArray(list) ? [...list] : null;
    },
    // Shows the section of this name, leaving each section's own chosen level, page and open list as they were. Says whether it changed anything.
    show(name) {
      if (!sections[name] || name === s.section) return false;
      s.section = name;
      return true;
    },
    // Shows the other section. Says whether there was one to show.
    switchSection: () => s.hasBonus && s.show(s.section === 'main' ? 'bonus' : 'main'),
    // Puts the key highlight on the section's button or back on the grid; the button only where there is one, and on the title.
    setFocus(to) {
      if (to !== 'grid' && !(to === 'section' && s.hasBonus && s.state === 'title')) return false;
      if (to === s.focus) return false;
      s.focus = to;
      return true;
    },
    // How many levels a page of the title's grid holds.
    rows: PER_PAGE,
    // Whether a key has been pressed this visit: a phone that has only been touched is not shown
    // what only keys can do (the settings screen's controls).
    keyed: false,
    // Whether the level at this place may be started. With nothing said of which are open, all are.
    isOpen: (i) => !s.open || s.open[i] === true,
    // Whether there is a level after the one chosen, for the cleared screen to offer.
    get onward() {
      return s.chosen < s.levels - 1;
    },
    // Chooses the level at this place, or the one this many on from the chosen one, wrapping
    // round. Says whether it changed anything. A level that is shut may be chosen, to be shown
    // with what opens it; it is only not started.
    choose(at, by = false) {
      s.focus = 'grid';
      const next = by ? (((s.chosen + at) % s.levels) + s.levels) % s.levels : Math.max(0, Math.min(s.levels - 1, at));
      if (next === s.chosen) return false;
      s.chosen = next;
      follow();
      return true;
    },
    // Turns the title's grid a page on (1) or back (-1), leaving the chosen level as it is, and
    // stopping at its ends. Says whether it changed anything.
    page(by) {
      const top = Math.max(0, Math.min(most(), s.top + Math.sign(by) * PER_PAGE));
      if (top === s.top) return false;
      s.top = top;
      return true;
    },
    tick(dt) {
      s.clock += dt;
      s.since += dt;
    },
    // Each of these says whether it changed anything, so the caller acts once. A shut level is
    // not started from the title.
    start: () => s.state === 'title' && s.isOpen(s.chosen) && to('playing'),
    pause: () => s.state === 'playing' && to('paused'),
    resume: () => s.state === 'paused' && to('playing'),
    // The curtain: the ending's climb, in place of the cleared screen when the level has one, which it
    // is followed by (`clear`). In it the keys are the shell's alone (`answer`), and the game steps on.
    curtain: () => s.state === 'playing' && to('curtain'),
    clear: () => (s.state === 'playing' || s.state === 'curtain') && to('cleared'),
    // A new run from anywhere but the title, which only `start` leaves.
    again: () => s.state !== 'title' && to('playing'),
    // Back to the title from the pause or the cleared screen, the level that was being played left
    // chosen (the caller resets it behind the title).
    menu: () => (s.state === 'paused' || s.state === 'cleared') && to('title') && (follow(), true),
    // The settings screen, open over the title or the pause, or null. While it is open the state
    // stays what it was, so the game stays paused behind it and the title stays alive, and leaving
    // it is going back to that. `screen` opens it and `unscreen` leaves it.
    settings: null,
    screen: () => (s.state === 'title' || s.state === 'paused') && !s.settings && !s.help && !s.comic && !!(s.settings = openScreen(s.state, s.keyed || !coarse)),
    unscreen: () => !!s.settings && !(s.settings = null),
    // The help screen, open over the title or the pause, or null, as the settings screen is, and never over it or it over the help: the state stays what it
    // was, and leaving it is going back to that. `guide` opens it and `unguide` leaves it. It remembers nothing: it opens at the first page.
    help: null,
    guide: () => (s.state === 'title' || s.state === 'paused') && !s.settings && !s.help && !s.comic && !!(s.help = openHelp(s.state)),
    unguide: () => !!s.help && !(s.help = null),
    // A page of the story (plans/story.md), open over the title or the cleared screen, or null: a painted comic page, `{ id, t, then, list, index,
    // whole }` as `openComic` in src/comic.js makes it. It is no state of the shell, as the settings and the help are none: the state stays what it was
    // under it, and it is never told over the settings or the help, nor over another page, nor in play, on the pause or in the curtain. `then` is what
    // brought it up (`'start'`, and later `'onward'`, `'menu'` or null), which the page does when it is left; `tell` opens it and `untell` leaves it, and
    // the page steps its clock (`stepComic`), which the shell does not. Where it is open every key, pad button and touch is asked of it first. `to`
    // clears it. `pages` is the table (a check may hand in a made-up one) and `motion` the share of motion shown (0 opens it whole).
    comic: null,
    // The ids of the pages seen, in the table's order (`galleryOf` in src/story.js), which main.js keeps up to date: the title's STORY plate, T and a pad's RB are
    // there while it holds one or more, and open the first of them with the list.
    gallery: [],
    tell(id, then = null, { list = null, motion = 1, pages = STORY_PAGES } = {}) {
      const page = pages.find((p) => p.id === id);
      if (!page || !(s.state === 'title' || s.state === 'cleared') || s.settings || s.help || s.comic) return false;
      s.comic = openComic(page, { then, list, motion });
      return true;
    },
    untell: () => !!s.comic && !(s.comic = null),
    // Whether the cleared screen has stood long enough for its buttons to be taken.
    get ready() {
      return (s.state !== 'cleared' && s.state !== 'curtain') || s.since >= SHELL.clearedHold;
    },
    // Whether the cleared screen's NEXT may be taken: there is a next level and it is open.
    get nextOpen() {
      return nextOpen();
    },
    // What a freshly pressed key asks for: on the title `{ choose: i }` (the highlight moved to the
    // level at that place), 'start' or 'shut' (a start asked of a level that is shut, which the title
    // answers by saying what opens it); in play 'pause', 'restart', 'note' (B marks a moment in the recording) or 'hint' (H, which the page answers only where a hint is on offer); on the pause 'resume',
    // 'restart' or 'menu'; on the cleared screen 'onward', 'again' or 'menu'; in the curtain 'skip' (Enter, Space or Escape, once it has stood
    // as long as the cleared screen's hold) and nothing else; 'settings' (O on the
    // title or the pause), 'help' (H there; in play H is 'hint', and a tap on the hint's plate, `{ hint: true }`, the same), 'mute', 'fullscreen' or null; and while the settings screen is open, what
    // it says a key means (`screenKey` in src/settings-screen.js, `helpKey` in src/help-screen.js for the help). It changes nothing: the caller
    // does what is asked.
    key(code) {
      if (typeof code !== 'string') return null;
      s.keyed = true;
      if (s.settings) s.settings.keys = true;
      return answer(code);
    },
    // The same for a fresh press of a gamepad's button, by its name as src/input.js gives it: 'up',
    // 'down', 'left' and 'right' (the d-pad, or the left stick pushed past its dead middle), 'a',
    // 'b', 'x', 'y', 'start' and 'select'. Start pauses and goes on. On the title the d-pad moves the
    // highlight and A or Start plays. On the pause A, B or Start go on, X starts again and Y goes back
    // to the menu. On the cleared screen A or Start is NEXT (AGAIN on the last level), X is AGAIN and
    // B or Y is MENU. Select opens the settings where O would, LB the help where H would and, on the title, RB the story where T would (where a page has been seen), and in play it asks for the hint ('hint'). In play RB marks a moment ('note') and the other buttons are controls,
    // not the shell's.
    pad(button) {
      if (s.comic) return comicPad(s.comic, button);
      if (s.help) return helpPad(s.help, button);
      if (s.settings) {
        // While a control waits for a key, B or Start stops it waiting and nothing else does anything:
        // a pad's button is not a key to give it.
        const c = s.settings.controls;
        if (c?.waiting) return button === 'b' || button === 'start' ? { screen: { controls: { ...c, waiting: false } } } : null;
        const code = PAD_KEYS[button] ?? (button === 'b' || button === 'start' || button === 'select' ? 'Escape' : null);
        return code ? answer(code) : null;
      }
      if (button === 'rb' && s.state === 'title') return s.gallery.length ? 'story' : null;
      if (button === 'select') return s.state === 'title' || s.state === 'paused' ? 'settings' : null;
      if (button === 'lb') return s.state === 'title' || s.state === 'paused' ? 'help' : s.state === 'playing' ? 'hint' : null;
      if (s.state === 'playing') return button === 'start' ? 'pause' : button === 'rb' ? 'note' : null;
      if (s.state === 'paused') return button === 'a' || button === 'b' || button === 'start' ? 'resume' : button === 'x' ? 'restart' : button === 'y' ? 'menu' : null;
      if (s.state === 'title') return button === 'a' || button === 'start' || Object.hasOwn(PAD_MOVES, button) ? answer(PAD_KEYS[button] ?? 'Enter') : null;
      if (s.state === 'curtain') return s.ready && (button === 'a' || button === 'b' || button === 'start') ? 'skip' : null;
      if (s.state === 'cleared') return button === 'a' || button === 'start' ? answer('Enter') : button === 'x' ? answer('KeyR') : button === 'b' || button === 'y' ? answer('Escape') : null;
      return null;
    },
    // The same for a touch or a click: on a button of the page ('pause'), or on a button the readouts
    // drew: `{ level: i }`, a level on the title; `{ page: 1 }` or `{ page: -1 }`, the arrows that turn
    // the title's grid, which ask for 'pageOn' and 'pageBack'; `{ settings: 'open' }`, the way into the
    // settings on the title and the pause, `{ help: 'open' }` the way into the help; 'resume', 'restart', 'menu' and 'full' on the pause; 'next',
    // 'again' and 'menu' on the cleared screen. Anywhere else ('screen') is nothing. A level touched on
    // the title is chosen and started, or, if it is shut, chosen and answered with 'shut'; the caller
    // chooses it first, with `choose`, so the answer is for the level touched. While the settings
    // screen is open, a touch means what it says (`screenTouch`).
    touch(on) {
      if (s.comic) return comicTouch(s.comic, on);
      if (s.help) return helpTouch(s.help, on);
      if (s.settings) return screenTouch(s.settings, on);
      const st = s.state;
      if (on && typeof on === 'object') {
        if (on.settings === 'open') return st === 'title' || st === 'paused' ? 'settings' : null;
        if (on.help === 'open') return st === 'title' || st === 'paused' ? 'help' : null;
        if (on.story === 'open') return st === 'title' && s.gallery.length ? 'story' : null;
        if (on.hint === true) return st === 'playing' ? 'hint' : null;
        if (Number.isInteger(on.level)) return st === 'title' ? (s.isOpen(on.level) ? 'start' : 'shut') : null;
        if (on.section === true) return st === 'title' && s.hasBonus ? 'section' : null;
        if (on.page === 1 || on.page === -1) return st === 'title' ? (on.page > 0 ? 'pageOn' : 'pageBack') : null;
        return null;
      }
      if (on === 'pause') return st === 'playing' ? 'pause' : st === 'paused' ? 'resume' : null;
      if (on === 'resume') return st === 'paused' ? 'resume' : null;
      if (on === 'restart') return st === 'paused' || st === 'playing' ? 'restart' : null;
      if (on === 'menu') return (st === 'paused' || (st === 'cleared' && s.ready)) ? 'menu' : null;
      if (on === 'next') return st === 'cleared' && s.ready && nextOpen() ? 'onward' : null;
      if (on === 'again') return st === 'cleared' && s.ready ? 'again' : null;
      if (on === 'skip') return st === 'curtain' && s.ready ? 'skip' : null;
      if (on === 'mute') return 'mute';
      if (on === 'full') return st === 'paused' ? 'fullscreen' : null;
      return null;
    },
  };
  follow(sections.main);
  if (sections.bonus) follow(sections.bonus);
  return s;
}

export const GOVERNOR = {
  // Frames are judged a window at a time, by the mean of a window this long, in milliseconds
  // of the frames themselves: one slow frame is a hitch, a slow second is a slow machine.
  windowMs: 1000,
  // A window is slow above this mean and fast below that one, in milliseconds a frame.
  slowMs: 21,
  fastMs: 18.5,
  // How many slow windows in a row turn the quality down, and fast ones turn it up. Up is
  // much the slower, so the picture does not flicker between tiers.
  downWindows: 2,
  upWindows: 20,
  // A climb that had to be undone makes the wait before the next this many times longer, up
  // to `backoffMost` times the first: a machine on the edge of a tier tries the dearer one
  // after twenty seconds, then a minute, then three, then every nine.
  backoff: 3,
  backoffMost: 27,
  // A gap longer than this is a hidden tab or a stall, not the pass's cost, and is not counted.
  ignoreMs: 250,
  // A step down that left frames at this share of what they were, or more, bought nothing:
  // the screen or something else sets the pace, so the step is undone and that pace is
  // taken as the best this machine does.
  gain: 0.88,
  // How far above a learnt pace counts as slow, and as fast.
  paceSlow: 1.2,
  paceFast: 1.08,
};

// Picks the post pass's `quality` (2, 1 or 0) from the time frames take. It is handed each
// frame's time and reads no clock of its own, so it can be tested with made-up frames and
// is the one thing in the game that depends on the wall.
export function createGovernor(knobs = {}) {
  const G = { ...GOVERNOR, ...knobs };
  let sum = 0;
  let frames = 0;
  let slow = 0;
  let fast = 0;
  let slowSum = 0;
  // One window after any change is thrown away: the change itself can cost a frame or two.
  let settle = false;
  // The mean before the last step down while that step is still being weighed, or 0.
  let probe = 0;
  let backoff = 1;
  // The quality last climbed to, so a fall straight back from it is known for a failed climb.
  let climbed = -1;
  // The frame time something other than the pass holds this machine to, once learnt.
  let pace = 0;

  const change = (to) => {
    g.quality = to;
    g.changes++;
    slow = fast = slowSum = 0;
    settle = true;
  };

  const judge = (mean) => {
    if (settle) return void (settle = false);
    const isSlow = mean > Math.max(G.slowMs, pace * G.paceSlow);
    const isFast = mean < Math.max(G.fastMs, pace * G.paceFast);
    if (probe) {
      // The first window after a step down says whether it bought anything.
      const before = probe;
      probe = 0;
      if (mean > before * G.gain) {
        pace = before;
        climbed = -1;
        return change(g.quality + 1);
      }
    }
    slow = isSlow ? slow + 1 : 0;
    slowSum = isSlow ? slowSum + mean : 0;
    fast = isFast ? fast + 1 : 0;
    if (slow >= G.downWindows && g.quality > 0) {
      if (g.quality === climbed) backoff = Math.min(G.backoffMost, backoff * G.backoff);
      climbed = -1;
      probe = slowSum / slow;
      change(g.quality - 1);
    } else if (fast >= G.upWindows * backoff && g.quality < 2) {
      climbed = g.quality + 1;
      change(climbed);
    } else if (fast >= G.upWindows * backoff && g.quality === 2) {
      // Holding the top tier for a full wait forgives earlier failed climbs.
      backoff = 1;
      fast = 0;
    }
  };

  const g = {
    quality: 2,
    // How many times the quality has changed, and how many frames have been counted.
    changes: 0,
    frames: 0,
    get pace() {
      return pace;
    },
    // Takes one frame's time in milliseconds and gives back the quality to draw the next at.
    feed(ms) {
      if (!(ms > 0) || ms > G.ignoreMs) return g.quality;
      g.frames++;
      sum += ms;
      frames++;
      if (sum >= G.windowMs) {
        const mean = sum / frames;
        sum = frames = 0;
        judge(mean);
      }
      return g.quality;
    },
  };
  return g;
}
