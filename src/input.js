// The browser's keys and touches turned into the three things the game asks about: left,
// right and jet. Keyboard and on-screen buttons are kept apart and merged, so letting go of
// one never cancels the other.
const KEYS = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'jet',
  KeyW: 'jet',
  Space: 'jet',
};

export function createInput({ onRestart }) {
  const keys = { left: false, right: false, jet: false };
  const touch = { left: false, right: false, jet: false };
  const state = { left: false, right: false, jet: false };
  const merge = () => {
    for (const k in state) state[k] = keys[k] || touch[k];
  };

  addEventListener('keydown', (e) => {
    if (e.code === 'KeyR') onRestart();
    const k = KEYS[e.code];
    if (!k) return;
    e.preventDefault();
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
    for (const k in keys) keys[k] = touch[k] = false;
    merge();
  });

  for (const el of document.querySelectorAll('[data-hold]')) {
    const k = el.dataset.hold;
    const set = (down) => (e) => {
      e.preventDefault();
      if (down) el.setPointerCapture(e.pointerId);
      touch[k] = down;
      el.classList.toggle('down', down);
      merge();
    };
    el.addEventListener('pointerdown', set(true));
    el.addEventListener('pointerup', set(false));
    el.addEventListener('pointercancel', set(false));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  document.querySelector('[data-restart]')?.addEventListener('click', onRestart);

  return { state, touch: matchMedia('(pointer: coarse)').matches };
}
