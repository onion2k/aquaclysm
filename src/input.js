// The browser's keys and touches turned into the things the game asks about: left, right and
// jet. Keyboard and on-screen buttons are kept apart and merged, so letting go of one never
// cancels the other. Every fresh key press and every tap is also passed on as it is, for the
// shell to say what it means on the screen it is showing: nothing here knows about screens.

// The controls held in play, and the keys for each. A fourth (a tool on a key and a button of
// its own) is one more name here, a key or two below and a `data-hold` button in index.html.
export const CONTROLS = ['left', 'right', 'jet'];
const KEYS = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'jet',
  KeyW: 'jet',
  Space: 'jet',
};
// Keys the page would otherwise act on: scrolling, and Escape leaving fullscreen is the browser's own.
const QUIET_PAGE = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

// `onKey(code)` is told of every fresh key press, `onTap(name)` of every touch or click, with
// the name of the `data-tap` button it was on or 'screen', and `onFirstTouch` of the first of
// either, which is when sound may start.
export function createInput({ onKey, onTap, onFirstTouch }) {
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
  addEventListener('pointerdown', (e) => {
    first();
    const button = e.target instanceof Element ? e.target.closest('[data-tap]') : null;
    onTap(button ? button.dataset.tap : 'screen');
  });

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

  return { state, touch: matchMedia('(pointer: coarse)').matches };
}
