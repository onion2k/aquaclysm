import { CONTROLS, KEYS, sameKey } from './settings.js';

// The browser's keys, touches and gamepads turned into the things the game asks about: left,
// right, jet, down and freeze. Keyboard, on-screen buttons and pads are kept apart and merged, so letting
// go of one never cancels another. Every fresh key press, tap and press of a pad's button is also
// passed on as it is, for the shell to say what it means on the screen it is showing: nothing here
// knows about screens.

// The controls held in play, and the keys for each. Each has a `data-hold` button in index.html
// too. Two have buttons shown only while the game wants them: `down`, the jetpack turned over, in
// water and over ice (`game.wants.down`), and `freeze`, a tool's (`game.wants.freeze`), whose keys
// do nothing until something in the game reads them.
// The keys are the player's, kept in the settings (`keys` in src/settings.js) and read live, so a
// key given on the settings screen works at once; either Shift, Control or Alt is the one bound.
export { CONTROLS };
// Keys the page would otherwise act on: scrolling, and Escape leaving fullscreen is the browser's own.
const QUIET_PAGE = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

// A gamepad, read once a frame (`poll`) in the standard mapping: the left stick or the d-pad walks,
// A or the right trigger is the jet, the d-pad down or the stick pushed down past `down` is the
// down burn, X or the left trigger the freeze tool. The stick has a dead middle and no half speed,
// since the game's walk is on or off; a trigger is pressed past half way. The stick is pushed
// further for the burn than for a walk, so that a walk pushed a little low does not burn. The d-pad
// and the stick still choose on the title and in the lists, which are told of a press (`onPad`)
// and never read what is held.
export const PAD = { dead: 0.3, trigger: 0.5, down: 0.5 };
const PAD_HOLDS = { left: [14], right: [15], jet: [0, 7], down: [13], freeze: [2, 6] };
// The buttons the shell is told of when they are freshly pressed, by place, as `onPad(name)`.
const PAD_NAMES = { 0: 'a', 1: 'b', 2: 'x', 3: 'y', 8: 'select', 9: 'start', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };

// How far a touch on the screen may move, in CSS pixels, and still be a tap: further, and it is a
// thumb drawn across the screen.
export const SLOP = 10;

// `onKey(code)` is told of every fresh key press, `onTap(name)` of every touch or click, with
// the name of the `data-tap` button it was on or 'screen', and `onFirstTouch` of the first of
// either, which is when sound may start. A touch on a named button or a hold button says so as it
// goes down; one on the screen itself says 'screen' as it is lifted, unless it was drawn further
// than `SLOP` first, in which case `onDrag(dy, fresh)` is told how far down it has gone since it
// went down, in CSS pixels, as it moves (`fresh` the first time for each stroke), and it is no tap.
// `onPad(name)` is told of every fresh press of a pad's button or push of its stick (see `PAD_NAMES`).
// `keysOf()` gives the keys as they are now, each control's list of key codes.
export function createInput({ onKey, onTap, onFirstTouch, onDrag = () => {}, onPad = () => {}, keysOf = () => KEYS }) {
  const none = () => Object.fromEntries(CONTROLS.map((k) => [k, false]));
  const keys = none();
  const touch = none();
  const pad = none();
  const state = none();
  const merge = () => {
    for (const k of CONTROLS) state[k] = keys[k] || touch[k] || pad[k];
  };
  // What was last used to play: 'keys', 'pad' or 'touch' (a coarse pointer starts as touch).
  let last = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys';
  // The pads' buttons held at the last poll, by name, for a press to be told once.
  let padDown = new Set();

  let touched = false;
  const first = () => {
    if (touched) return;
    touched = true;
    onFirstTouch();
  };

  // The control a key is bound to now, or undefined; and every key held, with the control it held
  // as it went down, so a key let go lets go of what it held even if the keys were changed between.
  const bound = (code) => {
    const map = keysOf() ?? KEYS;
    const key = sameKey(code);
    return CONTROLS.find((c) => Array.isArray(map[c]) && map[c].includes(key));
  };
  const down = new Map();
  const fromKeys = () => {
    for (const k of CONTROLS) keys[k] = false;
    for (const k of down.values()) keys[k] = true;
    merge();
  };
  addEventListener('keydown', (e) => {
    first();
    last = 'keys';
    const k = bound(e.code);
    // A held key repeats: the page is still kept from scrolling, and nothing else is done twice.
    if (k || QUIET_PAGE.has(e.code)) e.preventDefault();
    if (e.repeat) return;
    onKey(e.code);
    if (!k) return;
    down.set(e.code, k);
    fromKeys();
  });
  addEventListener('keyup', (e) => {
    if (!down.delete(e.code)) return;
    fromKeys();
  });
  // A key held while the window loses focus never sends its keyup, and would stick.
  addEventListener('blur', () => {
    down.clear();
    for (const k of CONTROLS) keys[k] = touch[k] = false;
    for (const el of document.querySelectorAll('[data-hold].down')) el.classList.remove('down');
    merge();
  });

  // A touch or a click anywhere is a tap on the screen, unless it was on a named button, which
  // says its own name. A hold button is the screen too, so a thumb already on the jet can start.
  // Anywhere else, the tap is the lifting of a touch that did not travel, so that a thumb drawn
  // along the title's list turns it and starts nothing.
  let press = null;
  addEventListener('pointerdown', (e) => {
    first();
    if (e.pointerType === 'touch') last = 'touch';
    const on = e.target instanceof Element ? e.target : null;
    const button = on?.closest('[data-tap]');
    if (button || on?.closest('[data-hold]')) return onTap(button ? button.dataset.tap : 'screen');
    press = { id: e.pointerId, y: e.clientY, x: e.clientX, drawn: false };
  });
  addEventListener('pointermove', (e) => {
    if (!press || e.pointerId !== press.id) return;
    const dy = e.clientY - press.y;
    const fresh = !press.drawn;
    if (fresh && Math.hypot(dy, e.clientX - press.x) <= SLOP) return;
    press.drawn = true;
    onDrag(dy, fresh);
  });
  addEventListener('pointerup', (e) => {
    if (!press || e.pointerId !== press.id) return;
    const tap = !press.drawn;
    press = null;
    if (tap) onTap('screen');
  });
  addEventListener('pointercancel', (e) => press?.id === e.pointerId && (press = null));

  for (const el of document.querySelectorAll('[data-hold]')) {
    const k = el.dataset.hold;
    const set = (down) => (e) => {
      e.preventDefault();
      if (down) el.setPointerCapture?.(e.pointerId);
      touch[k] = down;
      el.classList.toggle('down', down);
      merge();
    };
    el.addEventListener('pointerdown', set(true));
    el.addEventListener('pointerup', set(false));
    el.addEventListener('pointercancel', set(false));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  for (const el of document.querySelectorAll('[data-tap]')) el.addEventListener('contextmenu', (e) => e.preventDefault());

  // Shows a control's button or hides it, as the game wants it, doing nothing when it is as asked.
  // A button hidden under a thumb is let go of, since its pointer will never be lifted from it.
  const shown = {};
  const show = (k, on) => {
    on = !!on;
    if (shown[k] === on) return;
    shown[k] = on;
    for (const el of document.querySelectorAll(`[data-hold="${k}"]`)) {
      el.hidden = !on;
      if (!on) el.classList.remove('down');
    }
    if (!on && touch[k]) {
      touch[k] = false;
      merge();
    }
  };

  // Reads every pad there is, once a frame. Each control is held while any pad holds it, and a pad
  // that has gone holds nothing, so what it held is let go. A fresh press is the first touch too.
  const poll = () => {
    let pads = [];
    try {
      pads = [...(navigator.getGamepads?.() ?? [])];
    } catch {
      // A page that may not read pads has none.
    }
    const now = none();
    const down = new Set();
    for (const p of pads) {
      if (!p || p.connected === false) continue;
      const on = (i) => !!p.buttons?.[i] && (p.buttons[i].pressed === true || p.buttons[i].value > PAD.trigger);
      const x = Number(p.axes?.[0]) || 0;
      const y = Number(p.axes?.[1]) || 0;
      for (const k of CONTROLS) now[k] ||= PAD_HOLDS[k].some(on);
      now.left ||= x < -PAD.dead;
      now.right ||= x > PAD.dead;
      now.down ||= y > PAD.down;
      for (const [i, name] of Object.entries(PAD_NAMES)) if (on(Number(i))) down.add(name);
      if (x < -PAD.dead) down.add('left');
      if (x > PAD.dead) down.add('right');
      if (y < -PAD.dead) down.add('up');
      if (y > PAD.dead) down.add('down');
    }
    if (CONTROLS.some((k) => pad[k] !== now[k])) {
      Object.assign(pad, now);
      merge();
    }
    const fresh = [...down].filter((name) => !padDown.has(name));
    padDown = down;
    if (!fresh.length) return;
    first();
    last = 'pad';
    for (const name of fresh) onPad(name);
  };

  // Rumbles every pad that can, for a buzz's pattern (milliseconds on, off, on, as a phone's), at
  // this strength from 0 to 1; at none, not at all.
  const rumble = (pattern, strength) => {
    if (!(strength > 0) || !Array.isArray(pattern)) return;
    let pads = [];
    try {
      pads = [...(navigator.getGamepads?.() ?? [])];
    } catch {}
    for (const p of pads) {
      const v = p?.vibrationActuator;
      if (!p || p.connected === false || typeof v?.playEffect !== 'function') continue;
      let at = 0;
      pattern.forEach((ms, i) => {
        if (i % 2 === 0) {
          const go = () => {
            try {
              v.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: 0.5 * strength, weakMagnitude: strength })?.catch?.(() => {});
            } catch {
              // A pad that will not rumble loses the rumble and nothing else.
            }
          };
          if (at === 0) go();
          else setTimeout(go, at);
        }
        at += ms;
      });
    }
  };

  return {
    state,
    show,
    poll,
    rumble,
    touch: matchMedia('(pointer: coarse)').matches,
    get last() {
      return last;
    },
  };
}
