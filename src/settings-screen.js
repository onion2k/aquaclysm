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
//   'putBack'                 every setting put back as it was
//   'back'                    the screen is left, for the title or the pause it was opened from
//   'mute', 'fullscreen'      as everywhere else
import { C } from './palette.js';
import { drawText, textWidth, centred } from './font.js';
import { CHOICES } from './settings.js';

// The lines, in order: a setting's line names its choices and what each is called; part C's
// controls are a line of their own, put in before `putBack`. `note` says, for each choice, what it
// does, on the line under the list.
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
  { id: 'putBack', say: 'PUT BACK AS IT WAS', note: 'EVERY SETTING TO WHAT IT WAS AT FIRST' },
];

// Every number of the screen's look, in the readouts' pixels.
export const SCREEN = {
  // The panel, centred across the screen, from this far down, and how far apart its lines are.
  w: 336,
  y: 34,
  h: 204,
  head: 24,
  firstLine: 72,
  gap: 26,
  // Where the choices start across the panel, and the room between two.
  choicesX: 112,
  choiceGap: 8,
  // How far a tap target reaches beyond what is drawn for it, each way, so a thumb finds it.
  reach: 4,
  // The entry on the title and the pause that opens the screen.
  entryH: 13,
};

// What the screen is while it is open: the place it was opened from, and the line chosen.
export function openScreen(from) {
  return { from, line: 0 };
}

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CHOOSE = new Set(['Enter', 'NumpadEnter', 'Space']);
const BACK = new Set(['Escape', 'Backspace', 'KeyO']);

// What a freshly pressed key asks for while the screen is open, or null. It changes nothing.
export function screenKey(screen, code) {
  const line = LINES[screen.line] ?? LINES[0];
  if (BACK.has(code)) return 'back';
  if (code === 'KeyM') return 'mute';
  if (code === 'KeyF') return 'fullscreen';
  if (UP.has(code)) return screen.line > 0 ? { line: screen.line - 1 } : null;
  if (DOWN.has(code)) return screen.line < LINES.length - 1 ? { line: screen.line + 1 } : null;
  if (line.choices && (LEFT.has(code) || RIGHT.has(code) || CHOOSE.has(code))) return { change: line.id, by: LEFT.has(code) ? -1 : 1 };
  if (line.id === 'putBack' && CHOOSE.has(code)) return 'putBack';
  return null;
}

// What a touch asks for while the screen is open: on something it drew (`{ settings: ... }`, as
// `drawScreen` records it), on a button, or anywhere else, which is nothing: a stray touch must not
// go on from the pause under the screen.
export function screenTouch(screen, on) {
  const s = on && typeof on === 'object' ? on.settings : undefined;
  if (s === 'back') return 'back';
  if (s === 'putBack') return 'putBack';
  if (s && typeof s === 'object' && typeof s.name === 'string' && typeof s.to === 'string') return { set: s.name, to: s.to };
  if (on === 'mute') return 'mute';
  if (on === 'full') return 'fullscreen';
  return null;
}

// A plate a button is drawn on: dark, a slate rim and a lit top edge.
function button(ctx, x, y, w, h, lit) {
  ctx.fillStyle = lit ? C.deep : 'rgba(11,12,20,0.86)';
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

// A tap target `{ on, x, y, w, h }` round what was drawn at x, y, w, h.
const target = (on, x, y, w, h) => ({ on, x: x - SCREEN.reach, y: y - SCREEN.reach, w: w + SCREEN.reach * 2, h: h + SCREEN.reach * 2 });

// The entry that opens the screen, drawn on the title and the pause where they say: a small
// plate reading SETTINGS, with the key that opens it on a desk. Records where it is to be touched.
export function drawEntry(ctx, x, y, touch, targets, centre = false) {
  const say = touch ? 'SETTINGS' : 'O  SETTINGS';
  const w = textWidth(say) + 10;
  const left = centre ? Math.round((ctx.canvas.width - w) / 2) : x;
  button(ctx, left, y, w, SCREEN.entryH, false);
  drawText(ctx, say, left + 5, y + 4, C.silver);
  if (!touch) drawText(ctx, 'O', left + 5, y + 4, C.yellow);
  targets.push(target({ settings: 'open' }, left, y, w, SCREEN.entryH));
}

// The screen, over whatever is behind it. `ui.settings` is `{ line, values, quality, from }`:
// the line chosen, the settings as they are, the tier the post pass is at and the place the
// screen was opened from. Records each choice, the line that puts everything back, and the way
// back, to be touched.
export function drawScreen(ctx, ui, targets) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const { line, values } = ui.settings;
  ctx.fillStyle = 'rgba(11,12,20,0.72)';
  ctx.fillRect(0, 0, W, H);

  // The panel, riveted as the title's plates are, with its name on a band across the top.
  const px = Math.round((W - SCREEN.w) / 2);
  const py = SCREEN.y;
  ctx.fillStyle = 'rgba(26,28,44,0.96)';
  ctx.fillRect(px, py, SCREEN.w, SCREEN.h);
  ctx.fillStyle = C.slate;
  ctx.fillRect(px, py, SCREEN.w, 1);
  ctx.fillRect(px, py + SCREEN.h - 1, SCREEN.w, 1);
  ctx.fillRect(px, py, 1, SCREEN.h);
  ctx.fillRect(px + SCREEN.w - 1, py, 1, SCREEN.h);
  ctx.fillStyle = C.deep;
  ctx.fillRect(px + 1, py + 1, SCREEN.w - 2, SCREEN.head - 2);
  ctx.fillStyle = C.steel;
  for (const [rx, ry] of [[px + 3, py + 3], [px + SCREEN.w - 5, py + 3], [px + 3, py + SCREEN.h - 5], [px + SCREEN.w - 5, py + SCREEN.h - 5]]) ctx.fillRect(rx, ry, 2, 2);
  const title = 'SETTINGS';
  drawText(ctx, title, Math.round((W - textWidth(title, 3)) / 2) + 1, py + 6, C.pitch, 3);
  drawText(ctx, title, Math.round((W - textWidth(title, 3)) / 2), py + 5, C.sky, 3);

  const lx = px + 20;
  LINES.forEach((l, i) => {
    const y = SCREEN.firstLine + i * SCREEN.gap;
    const chosen = i === line;
    if (chosen) {
      ctx.fillStyle = C.brick;
      ctx.fillRect(px + 8, y - 6, SCREEN.w - 16, 19);
      pointer(ctx, px + 10, y + 1, C.yellow);
    } else if (i > 0) {
      // A seam between lines, as the title's list has.
      ctx.fillStyle = C.brick;
      ctx.fillRect(px + 12, y - 7, SCREEN.w - 24, 1);
    }
    if (!l.choices) {
      // The line that puts everything back is a button of its own.
      const w = textWidth(l.say) + 12;
      button(ctx, lx, y - 3, w, 13, chosen);
      drawText(ctx, l.say, lx + 6, y + 1, chosen ? C.yellow : C.white);
      targets.push(target({ settings: 'putBack' }, lx, y - 3, w, 13));
      return;
    }
    drawText(ctx, l.say, lx, y + 1, chosen ? C.yellow : C.white);
    let x = px + SCREEN.choicesX;
    for (const c of l.choices) {
      const name = l.names[c];
      const w = textWidth(name) + 10;
      const on = values[l.id] === c;
      button(ctx, x, y - 3, w, 13, on);
      drawText(ctx, name, x + 5, y + 1, on ? C.yellow : C.steel);
      targets.push(target({ settings: { name: l.id, to: c } }, x, y - 3, w, 13));
      x += w + SCREEN.choiceGap;
    }
  });

  // What the chosen line does, said under the list, and on the picture's line, the tier it is at.
  const l = LINES[line] ?? LINES[0];
  let note = l.choices ? l.note[values[l.id]] : l.note;
  if (l.id === 'picture' && values.picture === 'auto' && Number.isInteger(ui.settings.quality)) note += ` - ${['LOW', 'MIDDLE', 'HIGH'][ui.settings.quality] ?? ''} NOW`;
  const ny = SCREEN.firstLine + LINES.length * SCREEN.gap - 4;
  centred(ctx, note, ny, C.sky);

  // The way back, at the foot of the panel; on a desk, the keys as well.
  const back = ui.touch ? 'BACK' : 'ESC  BACK';
  const bw = textWidth(back) + 12;
  const bx = Math.round((W - bw) / 2);
  const by = py + SCREEN.h - 22;
  button(ctx, bx, by, bw, 13, false);
  drawText(ctx, back, bx + 6, by + 4, C.silver);
  if (!ui.touch) drawText(ctx, 'ESC', bx + 6, by + 4, C.yellow);
  targets.push(target({ settings: 'back' }, bx, by, bw, 13));
  if (!ui.touch) centred(ctx, 'UP AND DOWN TO CHOOSE - LEFT AND RIGHT TO CHANGE', by - 13, C.steel);
}
