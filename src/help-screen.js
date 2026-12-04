// The help screen: what it draws and what a key, a pad's button or a tap on it means. It is shaped as the settings screen is
// (`src/settings-screen.js`) and reached from the same two places, the title and the pause, going back to whichever it came from; the shell
// asks it what a key or a touch means while it is open (`shell.help`), and the readouts ask it to draw itself. It is no state of the shell.
// Nothing here keeps a thing or does what is asked: `src/main.js` does. The chapters, the words and the lessons are `src/pictures/guide.js`,
// which this reads by its path and which names the kinds, so that nothing here does.
//
// What it asks for, as `shell.key`, `shell.pad` and `shell.touch` give it back to `src/main.js`:
//
//   { help: { page } }        the page turned to this one (held to the first and the last, and nothing is asked at either end)
//   'back'                    the screen is left, for the title or the pause it was opened from
//   'mute', 'fullscreen'      as everywhere else
//
// A page is a chapter: a head (HOW TO PLAY, the chapter's name, which page of how many), three rows of an entry each, a lesson on the left
// of a row drawn as a wall draws it (`drawLesson`, moved by the shell's clock) with the entry's name and its words beside it, and a foot
// with an arrow back, an arrow on, and BACK. Nothing is remembered: it opens at the first page.
import { C, see } from './palette.js';
import { drawText, textWidth, centred } from './font.js';
import { CHAPTERS, drawLesson, wordsOf } from './pictures/guide.js';
import { button, target, middle } from './settings-screen.js';

// Every number of the screen's look, in the readouts' pixels, with `y` and `h` the panel's and the rest measured from the panel's top left.
// The panel is 400 wide, centred; a row is 56 tall with its lesson from `lessonX` and `lessonY`, its name `nameY` down and its words from
// `wordsY`, a line `lineH` apart, from `textX` (a line of 72 is 287 wide); the foot's plates stand `footBottom` over the panel's foot.
export const HELP = {
  w: 400,
  y: 22,
  h: 228,
  head: 24,
  rows: 3,
  rowsY: 30,
  rowH: 56,
  lessonX: 10,
  lessonY: 11,
  textX: 70,
  nameY: 6,
  wordsY: 17,
  lineH: 8,
  footBottom: 9,
  // How far a tap target reaches beyond what is drawn for it, each way, and how big a plate is (as narrow as its word, or this).
  reach: 4,
  plateH: 13,
  plateW: 22,
  // The entry that opens the screen on the title and the pause.
  entryH: 13,
  entryW: 0,
};

// The same for a thumb, where everything to be touched is a target of 38 of these pixels each way at the least (48 CSS pixels at 667 by 375
// is 35, and 37 with a notch at the side), as `SCREEN_TOUCH` has it. The panel fills the height less the foot a phone holds back for its home bar (21 CSS pixels, 15 of these at 667 by 375), so that the foot's plates are inside the safe area.
export const HELP_TOUCH = {
  ...HELP,
  y: 4,
  h: 250,
  rowsY: 28,
  footBottom: 1,
  reach: 4,
  plateH: 30,
  plateW: 30,
  entryH: 30,
  entryW: 30,
};

const layout = (touch) => (touch ? HELP_TOUCH : HELP);
// How many pages there are: a chapter each.
export const PAGES = CHAPTERS.length;
// A page held to the pages there are: a number that is none is the first.
const held = (page) => (Number.isInteger(page) ? Math.max(0, Math.min(PAGES - 1, page)) : 0);

// What the screen is while it is open: the place it was opened from, and the page.
export function openHelp(from) {
  return { from, page: 0 };
}

// The page a turn of `by` goes to, as what is asked for, or null at either end.
function turned(help, by) {
  const now = held(help?.page);
  const next = now + by;
  return next < 0 || next >= PAGES || !Number.isInteger(help?.page) ? null : { help: { page: next } };
}

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const BACK = new Set(['Escape', 'Backspace', 'KeyH', 'Enter', 'NumpadEnter', 'Space']);

// What a freshly pressed key asks for while the screen is open, or null. It changes nothing.
export function helpKey(help, code) {
  if (BACK.has(code)) return 'back';
  if (code === 'KeyM') return 'mute';
  if (code === 'KeyF') return 'fullscreen';
  if (LEFT.has(code)) return turned(help, -1);
  if (RIGHT.has(code)) return turned(help, 1);
  return null;
}

// The same for a pad's button, by its name: the d-pad (or the stick) turns, B, Start and LB go back, and the rest are nothing.
export function helpPad(help, button) {
  if (button === 'b' || button === 'start' || button === 'lb') return 'back';
  if (button === 'left') return turned(help, -1);
  if (button === 'right') return turned(help, 1);
  return null;
}

// What a touch asks for while the screen is open: on something it drew (`{ help: 'on' | 'backward' | 'back' }`, as `drawHelp` records it),
// or anywhere else, which is nothing: a stray touch must not go on from the title or the pause under the screen.
export function helpTouch(help, on) {
  const h = on && typeof on === 'object' ? on.help : undefined;
  if (h === 'on') return turned(help, 1);
  if (h === 'backward') return turned(help, -1);
  if (h === 'back') return 'back';
  if (on === 'mute') return 'mute';
  if (on === 'full') return 'fullscreen';
  return null;
}

// How a plate's width goes: as narrow as its word, or the layout's least.
const widthOf = (L, say, pad = 10) => Math.max(L.plateW, textWidth(say) + pad);
const TRI_LEFT = ['..X', '.XX', 'XXX', '.XX', '..X'];
const TRI_RIGHT = TRI_LEFT.map((r) => [...r].reverse().join(''));
const triangle = (ctx, rows, x, y, color) => {
  ctx.fillStyle = color;
  rows.forEach((row, r) => [...row].forEach((c, i) => c === 'X' && ctx.fillRect(x + i, y + r, 1, 1)));
};

// The entry that opens the screen, drawn on the title and the pause where they say: a small plate reading HELP, with the key that opens it
// on a desk. Records where it is to be touched, and gives back how wide it is.
export function drawHelpEntry(ctx, x, y, touch, targets) {
  const L = layout(touch);
  const say = touch ? 'HELP' : 'H  HELP';
  const w = Math.max(L.entryW, textWidth(say) + 10);
  const ty = y + middle(L.entryH);
  button(ctx, x, y, w, L.entryH, false);
  drawText(ctx, say, x + 5, ty, C.silver);
  if (!touch) drawText(ctx, 'H', x + 5, ty, C.yellow);
  targets.push(target({ help: 'open' }, x, y, w, L.entryH, L));
  return w;
}

// The screen, over whatever is behind it. `ui.help` is `{ page, from }`; `ui.clock` is the shell's clock, which moves the lessons;
// `ui.controls` is what the walls are handed (`controlsShown`), so that a lesson of a control shows the player's own keys, pad or thumbs, and
// the words of the way they play are the ones shown. Records the arrow back, the arrow on and BACK, in that order, to be touched.
export function drawHelp(ctx, ui, targets) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const L = layout(ui.touch);
  const page = held(ui.help?.page);
  const chapter = CHAPTERS[page];
  const show = ui.controls?.show ?? (ui.touch ? 'thumbs' : 'keys');
  ctx.fillStyle = see(C.pitch, 0.72);
  ctx.fillRect(0, 0, W, H);

  // The panel, riveted as the settings screen's is, with its name on a band across the top.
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
  // HOW TO PLAY at the left, the chapter's name in yellow after it, and which page of how many at the right.
  const title = 'HOW TO PLAY';
  drawText(ctx, title, px + 11, py + 7, C.pitch, 2);
  drawText(ctx, title, px + 10, py + 6, C.sky, 2);
  drawText(ctx, chapter.say, px + 10 + textWidth(title, 2) + 14, py + 10, C.yellow);
  const count = `${page + 1}/${PAGES}`;
  drawText(ctx, count, px + L.w - 10 - textWidth(count), py + 10, C.silver);

  // The chapter's entries, a row each: the lesson at the left, then the entry's name and its words; an entry with no lesson has its words
  // across the row. A seam is drawn between rows.
  chapter.entries.forEach((entry, i) => {
    const top = py + L.rowsY + i * L.rowH;
    if (i > 0) {
      ctx.fillStyle = C.brick;
      ctx.fillRect(px + 12, top - 1, L.w - 24, 1);
    }
    const drawn = entry.lesson ? drawLesson(ctx, entry.lesson, px + L.lessonX, top + L.lessonY, ui.clock ?? 0, ui.controls, ui.touch === true) : null;
    const x = px + (drawn ? L.textX : L.lessonX);
    drawText(ctx, entry.say, x, top + L.nameY, C.yellow);
    wordsOf(entry, show).forEach((line, n) => drawText(ctx, line, x, top + L.wordsY + n * L.lineH, C.white));
  });

  // The foot: an arrow back and an arrow on, each dim where there is no page to turn to, and BACK; on a desk the keys as well.
  const ph = L.plateH;
  const by = py + L.h - L.footBottom - ph;
  const text = middle(ph);
  const arrow = (rows, x, on, kind) => {
    button(ctx, x, by, L.plateW, ph, false);
    triangle(ctx, rows, x + Math.floor((L.plateW - 3) / 2), by + Math.floor((ph - 5) / 2), on ? C.white : C.slate);
    targets.push(target({ help: kind }, x, by, L.plateW, ph, L));
  };
  arrow(TRI_LEFT, px + 10, page > 0, 'backward');
  arrow(TRI_RIGHT, px + 10 + L.plateW + 8, page < PAGES - 1, 'on');
  const back = ui.touch ? 'BACK' : 'ESC  BACK';
  const bw = widthOf(L, back, 12);
  const bx = px + L.w - 10 - bw;
  button(ctx, bx, by, bw, ph, false);
  drawText(ctx, back, bx + Math.floor((bw - textWidth(back)) / 2), by + text, C.silver);
  if (!ui.touch) drawText(ctx, 'ESC', bx + 6, by + text, C.yellow);
  targets.push(target({ help: 'back' }, bx, by, bw, ph, L));
  if (!ui.touch) centred(ctx, 'LEFT AND RIGHT TURN THE PAGE - H OR ESC GOES BACK', by + text, C.steel);
}
