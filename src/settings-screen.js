// The settings screen: what it draws and what a key or a tap on it means. It is reached from the
// title and from the pause, and goes back to whichever it came from; the shell asks it what a key
// or a touch means while it is open, and the readouts ask it to draw itself, a line each. Nothing
// here keeps a setting or does what is asked: `src/main.js` does, through `src/settings.js`.
//
// What it asks for, as `shell.key` and `shell.touch` give it back to `src/main.js`:
//
//   { line: i }               the line at this place is the one chosen
//   { change: name, by: ±1 }  that setting goes on to its next choice, or back to the one before
//   { set: name, to: choice } that setting is set to this choice
//   'putBack'                 every setting put back as it was, the keys too
//   'back'                    the screen is left, for the title or the pause it was opened from
//   'mute', 'fullscreen'      as everywhere else
//   { screen: {...} }         the screen's own state changed: the list of controls opened, left or
//                             moved about in (`controls`), with nothing kept
//   { bind: { control, slot, code } }  that key given to that control's slot (`withKey` in
//                             src/settings.js), which may refuse it; the screen then says why
//
// The controls line opens a list of the four controls, each with up to three keys: a slot is chosen
// and the next key pressed is given to it. It is shown where keys can be pressed: on a fine pointer,
// or once a key has been (`screen.keys`), and not on a phone that has only been touched.
import { C, see } from './palette.js';
import { drawText, textWidth, centred, eachCell } from './font.js';
import { CHOICES, CONTROLS, MOST_KEYS } from './settings.js';

// The lines, in order: a setting's line names its choices and what each is called; the controls
// are a line of their own, before `putBack`. `note` says, for each choice, what it does, on the line
// under the list.
export const LINES = [
  {
    id: 'motion',
    say: 'MOTION',
    choices: CHOICES.motion,
    names: { full: 'FULL', less: 'LESS', still: 'STILL' },
    note: { full: 'THE SCREEN SHAKES AND FLASHES', less: 'HALF THE SHAKE - NO LURCH', still: 'NO SHAKE, NO FLASH - THE TITLE STANDS' },
  },
  {
    id: 'picture',
    say: 'PICTURE',
    choices: CHOICES.picture,
    names: { auto: 'AUTO', low: 'LOW', middle: 'MIDDLE', high: 'HIGH' },
    note: { auto: 'SET BY HOW FAST THE GAME RUNS', low: 'HELD AT THE LEAST', middle: 'HELD AT THE MIDDLE', high: 'HELD AT THE MOST' },
  },
  {
    id: 'sound',
    say: 'SOUND',
    choices: CHOICES.sound,
    names: { on: 'ON', off: 'OFF' },
    note: { on: 'M TURNS IT OFF ANYWHERE', off: 'M TURNS IT ON ANYWHERE' },
  },
  { id: 'controls', say: 'CONTROLS', note: 'THE KEYS FOR WALKING, THE JET, DOWN AND BLOCKS' },
  { id: 'putBack', say: 'PUT BACK AS IT WAS', note: 'EVERY SETTING TO WHAT IT WAS AT FIRST - THE KEYS TOO' },
];

// The lines this screen shows: the controls only where keys can be pressed.
export const linesOf = (screen) => LINES.filter((l) => l.id !== 'controls' || screen?.keys !== false);

// What the list of controls calls each control, and each key.
export const CONTROL_NAMES = { left: 'LEFT', right: 'RIGHT', jet: 'JET', down: 'DOWN', place: 'BLOCK' };
const SPECIAL = { ArrowLeft: 'LEFT ARROW', ArrowRight: 'RIGHT ARROW', ArrowUp: 'UP ARROW', ArrowDown: 'DOWN ARROW', Space: 'SPACE', ShiftLeft: 'SHIFT', ControlLeft: 'CTRL', AltLeft: 'ALT', Comma: ',', Period: '.', Slash: '/', Minus: '-', Quote: "'" };
export function keyName(code) {
  if (typeof code !== 'string') return '-';
  if (Object.hasOwn(SPECIAL, code)) return SPECIAL[code];
  const m = /^(?:Key|Digit)(\w)$/.exec(code);
  return m ? m[1] : code.toUpperCase();
}
// Why a key was not given, as the list of controls says it.
const REFUSED = {
  Escape: 'ESC IS FOR GOING BACK',
  Backquote: 'THE BACKTICK OPENS THE PANEL',
  KeyO: 'O OPENS THE SETTINGS',
  KeyP: 'P PAUSES',
  KeyR: 'R STARTS AGAIN',
  KeyM: 'M TURNS THE SOUND ON AND OFF',
  KeyF: 'F IS FULLSCREEN',
  KeyN: 'N GOES ON TO THE NEXT LEVEL',
  KeyB: 'B MARKS A MOMENT IN THE RECORDING',
  KeyH: 'H OPENS THE HELP',
  KeyT: 'T OPENS THE STORY',
  Enter: 'ENTER CHOOSES',
  NumpadEnter: 'ENTER CHOOSES',
  last: 'IT WOULD LEAVE ANOTHER CONTROL NO KEY',
  unknown: 'THAT KEY CANNOT BE GIVEN TO A CONTROL',
};
export const refusal = (code) => `NOT THAT ONE - ${REFUSED[code] ?? REFUSED.unknown}`;

// Every number of the screen's look, in the readouts' pixels.
export const SCREEN = {
  // The panel, centred across the screen, from this far down, and how far apart its lines are.
  w: 336,
  y: 22,
  h: 228,
  head: 24,
  firstLine: 60,
  gap: 26,
  // Where the choices start across the panel, and the room between two.
  choicesX: 112,
  choiceGap: 8,
  // How far a tap target reaches beyond what is drawn for it, each way, so a thumb finds it.
  reach: 4,
  // The entry on the title and the pause that opens the screen.
  entryH: 13,
  // How tall a choice's plate is, and how narrow it may be (as narrow as its word).
  plateH: 13,
  plateW: 0,
};

// The same on a coarse pointer, where everything to be touched is a thumb's target: 38 of these
// pixels each way at the least (48 CSS pixels at 667 by 375 is 35, and 37 with a notch at the side),
// and the lines as far apart, so no target is over another. The panel fills the height.
export const SCREEN_TOUCH = {
  ...SCREEN,
  y: 4,
  h: 262,
  head: 24,
  firstLine: 34,
  gap: 38,
  choiceGap: 8,
  reach: 4,
  entryH: 30,
  plateH: 30,
  plateW: 30,
};

// How wide a key's slot is in the list of controls, and where the slots start across the panel.
const SLOT_W = 64;
const SLOTS_X = 104;

// What the screen is while it is open: the place it was opened from, the line chosen, whether keys
// can be pressed (and the controls line is shown), and the list of controls if it is open:
// `{ row, slot, waiting, said }`, the control and slot chosen, whether the next key is to be given
// to it, and the key last refused, if one was.
export function openScreen(from, keys = true) {
  return { from, line: 0, keys, controls: null };
}
const listOpen = () => ({ screen: { controls: { row: 0, slot: 0, waiting: false, said: null } } });

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CHOOSE = new Set(['Enter', 'NumpadEnter', 'Space']);
const BACK = new Set(['Escape', 'Backspace', 'KeyO']);

// What a freshly pressed key asks for while the screen is open, or null. It changes nothing.
export function screenKey(screen, code) {
  const c = screen.controls;
  if (c) {
    // Waiting, every key is the one to give, the kept ones too, which are refused and said so.
    if (c.waiting) return { bind: { control: CONTROLS[c.row] ?? CONTROLS[0], slot: c.slot, code } };
    const move = (to) => ({ screen: { controls: { ...c, ...to, said: null } } });
    if (BACK.has(code)) return { screen: { controls: null } };
    if (code === 'KeyM') return 'mute';
    if (code === 'KeyF') return 'fullscreen';
    if (UP.has(code)) return c.row > 0 ? move({ row: c.row - 1 }) : null;
    if (DOWN.has(code)) return c.row < CONTROLS.length - 1 ? move({ row: c.row + 1 }) : null;
    if (LEFT.has(code)) return c.slot > 0 ? move({ slot: c.slot - 1 }) : null;
    if (RIGHT.has(code)) return c.slot < MOST_KEYS - 1 ? move({ slot: c.slot + 1 }) : null;
    if (CHOOSE.has(code)) return move({ waiting: true });
    return null;
  }
  const lines = linesOf(screen);
  const line = lines[screen.line] ?? lines[0];
  if (BACK.has(code)) return 'back';
  if (code === 'KeyM') return 'mute';
  if (code === 'KeyF') return 'fullscreen';
  if (UP.has(code)) return screen.line > 0 ? { line: screen.line - 1 } : null;
  if (DOWN.has(code)) return screen.line < lines.length - 1 ? { line: screen.line + 1 } : null;
  if (line.choices && (LEFT.has(code) || RIGHT.has(code) || CHOOSE.has(code))) return { change: line.id, by: LEFT.has(code) ? -1 : 1 };
  if (line.id === 'controls' && (RIGHT.has(code) || CHOOSE.has(code))) return listOpen();
  if (line.id === 'putBack' && CHOOSE.has(code)) return 'putBack';
  return null;
}

// What a touch asks for while the screen is open: on something it drew (`{ settings: ... }`, as
// `drawScreen` records it), on a button, or anywhere else, which is nothing: a stray touch must not
// go on from the pause under the screen.
export function screenTouch(screen, on) {
  const s = on && typeof on === 'object' ? on.settings : undefined;
  if (screen.controls) {
    if (s === 'controlsBack') return { screen: { controls: null } };
    const row = CONTROLS.indexOf(s?.control);
    if (row >= 0 && Number.isInteger(s.slot) && s.slot >= 0 && s.slot < MOST_KEYS) return { screen: { controls: { row, slot: s.slot, waiting: true, said: null } } };
  } else {
    if (s === 'back') return 'back';
    if (s === 'putBack') return 'putBack';
    if (s === 'controls' && screen.keys !== false) return listOpen();
    if (s && typeof s === 'object' && typeof s.name === 'string' && typeof s.to === 'string') return { set: s.name, to: s.to };
  }
  if (on === 'mute') return 'mute';
  if (on === 'full') return 'fullscreen';
  return null;
}

// A plate a button is drawn on: dark, a slate rim and a lit top edge.
export function button(ctx, x, y, w, h, lit) {
  ctx.fillStyle = lit ? C.deep : see(C.pitch, 0.86);
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = lit ? C.yellow : C.slate;
  ctx.fillRect(x, y, w, 1);
  ctx.fillRect(x, y + h - 1, w, 1);
  ctx.fillRect(x, y, 1, h);
  ctx.fillRect(x + w - 1, y, 1, h);
}

const POINTER = ['X..', 'XX.', 'XXX', 'XX.', 'X..'];
function pointer(ctx, x, y, color) {
  ctx.fillStyle = color;
  POINTER.forEach((row, r) => [...row].forEach((c, i) => c === 'X' && ctx.fillRect(x + i, y + r, 1, 1)));
}

// A tap target `{ on, x, y, w, h }` round what was drawn at x, y, w, h, reaching `L.reach` beyond it.
export const target = (on, x, y, w, h, L = SCREEN) => ({ on, x: x - L.reach, y: y - L.reach, w: w + L.reach * 2, h: h + L.reach * 2 });
// How far down a plate of this height a line of text sits, to be in its middle.
export const middle = (h) => Math.floor((h - 5) / 2);
// The screen's look for this pointer.
const layout = (touch) => (touch ? SCREEN_TOUCH : SCREEN);

// How wide the entry that opens the screen is, so that another can be drawn beside it.
export const entryWidth = (touch) => Math.max(layout(touch).plateW, textWidth(touch ? 'SETTINGS' : 'O  SETTINGS') + 10);

// The entry that opens the screen, drawn on the title and the pause where they say: a small
// plate reading SETTINGS, with the key that opens it on a desk. Records where it is to be touched.
export function drawEntry(ctx, x, y, touch, targets, centre = false) {
  const L = layout(touch);
  const say = touch ? 'SETTINGS' : 'O  SETTINGS';
  const w = Math.max(L.plateW, textWidth(say) + 10);
  const left = centre ? Math.round((ctx.canvas.width - w) / 2) : x;
  const ty = y + middle(L.entryH);
  button(ctx, left, y, w, L.entryH, false);
  drawText(ctx, say, left + 5, ty, C.silver);
  if (!touch) drawText(ctx, 'O', left + 5, ty, C.yellow);
  targets.push(target({ settings: 'open' }, left, y, w, L.entryH, L));
}

// The entry at the title's top right that shows the other section of levels, mirroring the settings entry at the top left: a plate saying
// where it goes (BONUS on the main run, LEVELS on the bonus list), lit while a key's highlight is on it. Both words stand on a plate of one
// width, so the entry does not change size as it is pressed. Records where it is to be touched.
export function drawSectionEntry(ctx, touch, targets, say, focused) {
  const L = layout(touch);
  const w = Math.max(L.plateW, Math.max(textWidth('BONUS'), textWidth('LEVELS')) + 10);
  const left = ctx.canvas.width - 6 - w;
  const y = 6;
  button(ctx, left, y, w, L.entryH, focused);
  drawText(ctx, say, left + Math.round((w - textWidth(say)) / 2), y + middle(L.entryH), focused ? C.yellow : C.silver);
  targets.push(target({ section: true }, left, y, w, L.entryH, L));
}

// The screen, over whatever is behind it. `ui.settings` is `{ line, values, quality, from }`:
// the line chosen, the settings as they are, the tier the post pass is at and the place the
// screen was opened from. Records each choice, the line that puts everything back, and the way
// back, to be touched.
export function drawScreen(ctx, ui, targets) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const L = layout(ui.touch);
  const { line, values } = ui.settings;
  const LINES = linesOf(ui.settings);
  const list = ui.settings.controls;
  ctx.fillStyle = see(C.pitch, 0.72);
  ctx.fillRect(0, 0, W, H);

  // The panel, riveted as the title's plates are, with its name on a band across the top.
  const px = Math.round((W - L.w) / 2);
  const py = L.y;
  ctx.fillStyle = see(C.night, 0.96);
  ctx.fillRect(px, py, L.w, L.h);
  ctx.fillStyle = C.slate;
  ctx.fillRect(px, py, L.w, 1);
  ctx.fillRect(px, py + L.h - 1, L.w, 1);
  ctx.fillRect(px, py, 1, L.h);
  ctx.fillRect(px + L.w - 1, py, 1, L.h);
  ctx.fillStyle = C.deep;
  ctx.fillRect(px + 1, py + 1, L.w - 2, L.head - 2);
  ctx.fillStyle = C.steel;
  for (const [rx, ry] of [[px + 3, py + 3], [px + L.w - 5, py + 3], [px + 3, py + L.h - 5], [px + L.w - 5, py + L.h - 5]]) ctx.fillRect(rx, ry, 2, 2);
  const title = list ? 'CONTROLS' : 'SETTINGS';
  drawText(ctx, title, Math.round((W - textWidth(title, 3)) / 2) + 1, py + 6, C.pitch, 3);
  drawText(ctx, title, Math.round((W - textWidth(title, 3)) / 2), py + 5, C.sky, 3);

  const lx = px + 20;
  if (list) return drawControls(ctx, ui, targets, L, px, py, lx);
  // A line's plates start three pixels over its words' line on a desk, and are centred on it on a
  // coarse pointer; its words sit in the middle of its plates.
  const ph = L.plateH;
  const text = middle(ph);
  LINES.forEach((l, i) => {
    const y = L.firstLine + i * L.gap;
    const top = y - 3;
    const chosen = i === line;
    if (chosen) {
      ctx.fillStyle = C.brick;
      ctx.fillRect(px + 8, top - 3, L.w - 16, ph + 6);
      pointer(ctx, px + 10, top + text, C.yellow);
    } else if (i > 0) {
      // A seam between lines, as the title's list has.
      ctx.fillStyle = C.brick;
      ctx.fillRect(px + 12, top - 4, L.w - 24, 1);
    }
    if (!l.choices) {
      // The line that puts everything back, and the one that opens the controls, are buttons.
      const w = Math.max(L.plateW, textWidth(l.say) + 12);
      button(ctx, lx, top, w, ph, chosen);
      drawText(ctx, l.say, lx + 6, top + text, chosen ? C.yellow : C.white);
      targets.push(target({ settings: l.id }, lx, top, w, ph, L));
      return;
    }
    drawText(ctx, l.say, lx, top + text, chosen ? C.yellow : C.white);
    let x = px + L.choicesX;
    for (const c of l.choices) {
      const name = l.names[c];
      const w = Math.max(L.plateW, textWidth(name) + 10);
      const on = values[l.id] === c;
      button(ctx, x, top, w, ph, on);
      drawText(ctx, name, x + Math.floor((w - textWidth(name)) / 2), top + text, on ? C.yellow : C.steel);
      targets.push(target({ settings: { name: l.id, to: c } }, x, top, w, ph, L));
      x += w + L.choiceGap;
    }
  });

  // What the chosen line does, said under the list, and on the picture's line, the tier it is at.
  const l = LINES[line] ?? LINES[0];
  let note = l.choices ? l.note[values[l.id]] : l.note;
  if (l.id === 'picture' && values.picture === 'auto' && Number.isInteger(ui.settings.quality)) note += ` - ${['LOW', 'MIDDLE', 'HIGH'][ui.settings.quality] ?? ''} NOW`;
  const ny = L.firstLine + LINES.length * L.gap - (ui.touch ? 3 : 4);
  centred(ctx, note, ny, C.sky);

  // The way back, at the foot of the panel; on a desk, the keys as well.
  const back = ui.touch ? 'BACK' : 'ESC  BACK';
  const bw = Math.max(L.plateW, textWidth(back) + 12);
  const bx = Math.round((W - bw) / 2);
  const by = py + L.h - (ui.touch ? ph + 3 : 22);
  button(ctx, bx, by, bw, ph, false);
  drawText(ctx, back, bx + Math.floor((bw - textWidth(back)) / 2), by + text, C.silver);
  if (!ui.touch) drawText(ctx, 'ESC', bx + 6, by + text, C.yellow);
  targets.push(target({ settings: 'back' }, bx, by, bw, ph, L));
  if (!ui.touch) centred(ctx, 'UP AND DOWN TO CHOOSE - LEFT AND RIGHT TO CHANGE', by - 13, C.steel);
}

// The list of controls, in the panel: each control's name and its two slots, the one chosen lit, the
// one waiting for a key saying so; under them why a key was refused, or how a key is given; and the
// way back to the settings.
function drawControls(ctx, ui, targets, L, px, py, lx) {
  const W = ctx.canvas.width;
  const { values, controls: c } = ui.settings;
  const ph = L.plateH;
  const text = middle(ph);
  CONTROLS.forEach((k, i) => {
    const top = L.firstLine + i * L.gap - 3;
    const chosen = i === c.row;
    if (chosen) {
      ctx.fillStyle = C.brick;
      ctx.fillRect(px + 8, top - 3, L.w - 16, ph + 6);
      pointer(ctx, px + 10, top + text, C.yellow);
    } else if (i > 0) {
      ctx.fillStyle = C.brick;
      ctx.fillRect(px + 12, top - 4, L.w - 24, 1);
    }
    drawText(ctx, CONTROL_NAMES[k], lx, top + text, chosen ? C.yellow : C.white);
    for (let slot = 0; slot < MOST_KEYS; slot++) {
      const x = px + SLOTS_X + slot * (SLOT_W + L.choiceGap);
      const here = chosen && slot === c.slot;
      const waiting = here && c.waiting;
      // An empty slot is drawn empty, and may be given a key like any other.
      const key = values.keys?.[k]?.[slot];
      const say = waiting ? 'PRESS A KEY' : key ? keyName(key) : '';
      button(ctx, x, top, SLOT_W, ph, here);
      drawText(ctx, say, x + Math.floor((SLOT_W - textWidth(say)) / 2), top + text, waiting ? C.yellow : here ? C.white : C.silver);
      targets.push(target({ settings: { control: k, slot } }, x, top, SLOT_W, ph, L));
    }
  });
  const ny = L.firstLine + CONTROLS.length * L.gap - (ui.touch ? 3 : 4);
  if (c.said) centred(ctx, refusal(c.said), ny, C.orange);
  else centred(ctx, c.waiting ? 'THE NEXT KEY PRESSED IS GIVEN TO IT' : ui.touch ? 'TAP A KEY, THEN PRESS THE NEW ONE' : 'ENTER, THEN THE NEW KEY - ONE TAKEN SWAPS', ny, C.sky);
  const back = ui.touch ? 'BACK' : 'ESC  BACK';
  const bw = Math.max(L.plateW, textWidth(back) + 12);
  const bx = Math.round((W - bw) / 2);
  const by = py + L.h - (ui.touch ? ph + 3 : 22);
  button(ctx, bx, by, bw, ph, false);
  drawText(ctx, back, bx + Math.floor((bw - textWidth(back)) / 2), by + text, C.silver);
  if (!ui.touch) drawText(ctx, 'ESC', bx + 6, by + text, C.yellow);
  targets.push(target({ settings: 'controlsBack' }, bx, by, bw, ph, L));
  if (!ui.touch) centred(ctx, 'UP AND DOWN, LEFT AND RIGHT TO CHOOSE', by - 13, C.steel);
}

// What the wall picture of the controls is to show (the `mural` kind's `controls` lesson, in
// src/pictures/mural.js), as src/main.js hands it to the drawing: `{ show, caps }`, `show` the keys
// ('keys'), a pad's buttons ('pad') or the on-screen buttons ('thumbs'), by what was `last` used to
// play, and `caps` what is on each of left, right, the jet, down and the placing control, as rows of a picture five wide at
// most and five tall ('X' lit, '.' not): a key's own letter or sign, or a pad's d-pad arrows and its
// A. The picture knows nothing of keys and draws what it is handed. Made again only when the keys
// or `last` change.
const CAP = {
  ArrowUp: ['..X..', '.XXX.', 'XXXXX', '..X..', '..X..'],
  ArrowDown: ['..X..', '..X..', 'XXXXX', '.XXX.', '..X..'],
  ArrowLeft: ['..X..', '.XX..', 'XXXXX', '.XX..', '..X..'],
  ArrowRight: ['..X..', '..XX.', 'XXXXX', '..XX.', '..X..'],
  Space: ['.....', '.....', '.....', 'X...X', 'XXXXX'],
  ShiftLeft: ['..X..', '.X.X.', 'X...X', '.X.X.', '.XXX.'],
  ControlLeft: ['..X..', '.X.X.', 'X...X', '.....', '.....'],
  AltLeft: ['XX...', '..X..', '...X.', '...XX', '.....'],
};
const MARKS = { Comma: ',', Period: '.', Slash: '/', Minus: '-', Quote: "'" };
// A key's cap as rows: its sign, or its one letter in the game's lettering.
export function keyCap(code) {
  if (Object.hasOwn(CAP, code)) return CAP[code];
  const one = MARKS[code] ?? /^(?:Key|Digit)(\w)$/.exec(code ?? '')?.[1];
  const rows = Array.from({ length: 5 }, () => [...'...']);
  if (one) eachCell(one, (c, r) => (rows[r][c] = 'X'));
  return rows.map((r) => r.join(''));
}
const PAD_CAPS = { left: CAP.ArrowLeft, right: CAP.ArrowRight, jet: keyCap('KeyA'), down: CAP.ArrowDown, place: keyCap('KeyX') };
let shownBefore = null;
export function controlsShown(last, keys) {
  if (shownBefore && shownBefore.last === last && shownBefore.keys === keys) return shownBefore.out;
  const show = last === 'pad' ? 'pad' : last === 'touch' ? 'thumbs' : 'keys';
  const caps = show === 'pad' ? PAD_CAPS : Object.fromEntries(CONTROLS.map((k) => [k, keyCap(keys?.[k]?.[0])]));
  shownBefore = { last, keys, out: { show, caps } };
  return shownBefore.out;
}
