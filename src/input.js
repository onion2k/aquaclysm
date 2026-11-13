// The browser's keys and touches turned into the things the game asks about: left, right, jet
// and freeze. Keyboard and on-screen buttons are kept apart and merged, so letting go of one never
// cancels the other. Every fresh key press and every tap is also passed on as it is, for the
// shell to say what it means on the screen it is showing: nothing here knows about screens.

// The controls held in play, and the keys for each. Each has a `data-hold` button in index.html
// too. The fourth, `freeze`, is a tool's: its button is shown only while the game wants it
// (`game.wants.freeze`), and its keys do nothing until something in the game reads them.
export const CONTROLS = ['left', 'right', 'jet', 'freeze'];
const KEYS = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'jet',
  KeyW: 'jet',
  Space: 'jet',
  KeyX: 'freeze',
  ShiftLeft: 'freeze',
  ShiftRight: 'freeze',
};
// Keys the page would otherwise act on: scrolling, and Escape leaving fullscreen is the browser's own.
const QUIET_PAGE = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

// How far a touch on the screen may move, in CSS pixels, and still be a tap: further, and it is a
// thumb drawn across the screen.
export const SLOP = 10;

// `onKey(code)` is told of every fresh key press, `onTap(name)` of every touch or click, with
// the name of the `data-tap` button it was on or 'screen', and `onFirstTouch` of the first of
// either, which is when sound may start. A touch on a named button or a hold button says so as it
// goes down; one on the screen itself says 'screen' as it is lifted, unless it was drawn further
// than `SLOP` first, in which case `onDrag(dy, fresh)` is told how far down it has gone since it
// went down, in CSS pixels, as it moves (`fresh` the first time for each stroke), and it is no tap.
export function createInput({ onKey, onTap, onFirstTouch, onDrag = () => {} }) {
  const none = () => Object.fromEntries(CONTROLS.map((k) => [k, false]));
  const keys = none();
  const touch = none();
  const state = none();
  const merge = () => {
    for (const k of CONTROLS) state[k] = keys[k] || touch[k];
  };

  let touched = false;
  const first = () => {
    if (touched) return;
    touched = true;
    onFirstTouch();
  };

  addEventListener('keydown', (e) => {
    first();
    const k = KEYS[e.code];
    // A held key repeats: the page is still kept from scrolling, and nothing else is done twice.
    if (k || QUIET_PAGE.has(e.code)) e.preventDefault();
    if (e.repeat) return;
    onKey(e.code);
    if (!k) return;
    keys[k] = true;
    merge();
  });
  addEventListener('keyup', (e) => {
    const k = KEYS[e.code];
    if (!k) return;
    keys[k] = false;
    merge();
  });
  // A key held while the window loses focus never sends its keyup, and would stick.
  addEventListener('blur', () => {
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

  return { state, show, touch: matchMedia('(pointer: coarse)').matches };
}
