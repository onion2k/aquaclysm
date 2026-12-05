// What the story draws in the readouts' pixels (480 by 270), as `src/help-screen.js` draws the help's entry and plates: the title's STORY plate beside the
// HELP plate, and the plates over a page of the story (SKIP at the bottom right, and in the gallery BACK in its place and an arrow back and an arrow on at the
// bottom left). Each records where it is to be touched, as `target` gives it. No page and no clock; nothing is kept here and nothing names a kind.
import { C } from './palette.js';
import { drawText, textWidth } from './font.js';
import { button, target, middle, SCREEN, SCREEN_TOUCH } from './settings-screen.js';

const layout = (touch) => (touch ? SCREEN_TOUCH : SCREEN);
// How wide an arrow plate is on a desk (a thumb's is the layout's own), and the room between two plates, which is twice the reach of a target so that the
// two targets meet and neither lies over the other (`HUD.helpGap`'s lesson).
export const COMIC_PLATES = { arrowW: 22, gap: 8, margin: 6, footTouch: 17 };

const TRI_LEFT = ['..X', '.XX', 'XXX', '.XX', '..X'];
const TRI_RIGHT = TRI_LEFT.map((r) => [...r].reverse().join(''));
const triangle = (ctx, rows, x, y, color) => {
  ctx.fillStyle = color;
  rows.forEach((row, r) => [...row].forEach((c, i) => c === 'X' && ctx.fillRect(x + i, y + r, 1, 1)));
};

// The entry on the title that opens the gallery, drawn where the title says (beside the HELP plate): a small plate reading STORY, with the key on a desk.
// Records where it is to be touched, and gives back how wide it is.
export function drawStoryEntry(ctx, x, y, touch, targets) {
  const L = layout(touch);
  const say = touch ? 'STORY' : 'T  STORY';
  const w = Math.max(L.plateW, textWidth(say) + 10);
  const ty = y + middle(L.entryH);
  button(ctx, x, y, w, L.entryH, false);
  drawText(ctx, say, x + 5, ty, C.silver);
  if (!touch) drawText(ctx, 'T', x + 5, ty, C.yellow);
  targets.push(target({ story: 'open' }, x, y, w, L.entryH, L));
  return w;
}

// The plates over a page: SKIP at the bottom right (`{ comic: 'skip' }`), or BACK there in the gallery, and in the gallery an arrow back and an arrow on at
// the bottom left (`{ comic: { turn: -1 } }` and `{ comic: { turn: 1 } }`), each dim at the end of the list, with which page of how many beside them.
// `gallery` is `{ index, of }` or null. Records SKIP (or BACK) first and then the arrows.
export function drawComicPlates(ctx, touch, gallery, targets) {
  const L = layout(touch);
  const say = gallery ? (touch ? 'BACK' : 'ESC  BACK') : touch ? 'SKIP' : 'ESC  SKIP';
  const w = Math.max(L.plateW, textWidth(say) + 10);
  const h = L.entryH;
  const x = ctx.canvas.width - COMIC_PLATES.margin - w;
  // On a phone the plates stand clear of the foot the home bar holds back (21 CSS pixels, 15 of these at 667 by 375), so that they are inside the safe area.
  const y = ctx.canvas.height - (touch ? COMIC_PLATES.footTouch : COMIC_PLATES.margin) - h;
  button(ctx, x, y, w, h, false);
  drawText(ctx, say, x + 5, y + middle(h), C.silver);
  if (!touch) drawText(ctx, 'ESC', x + 5, y + middle(h), C.yellow);
  targets.push(target({ comic: 'skip' }, x, y, w, h, L));
  if (!gallery) return;
  const aw = Math.max(L.plateW, COMIC_PLATES.arrowW);
  const arrow = (rows, ax, on, turn) => {
    button(ctx, ax, y, aw, h, false);
    triangle(ctx, rows, ax + Math.floor((aw - 3) / 2), y + Math.floor((h - 5) / 2), on ? C.white : C.slate);
    targets.push(target({ comic: { turn } }, ax, y, aw, h, L));
  };
  const ax = COMIC_PLATES.margin;
  arrow(TRI_LEFT, ax, gallery.index > 0, -1);
  arrow(TRI_RIGHT, ax + aw + COMIC_PLATES.gap, gallery.index < gallery.of - 1, 1);
  drawText(ctx, `${gallery.index + 1} OF ${gallery.of}`, ax + (aw + COMIC_PLATES.gap) * 2, y + middle(h), C.silver);
}
