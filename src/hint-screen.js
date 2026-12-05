// What a hint looks like on the readouts' canvas (plans/hints.md, part 2b): the plate that offers it, the card that says what the room wants and the
// marker that shows where. Nothing here decides anything or keeps anything: `src/hints.js` says what is on offer and what the room wants,
// `src/main.js` says when it was asked for and hands over the view, and this draws what it is handed and says what it drew (`ui.hint.out`).
// It names no kind: the entry and the place come from the rule's state.
//
// `ui.hint` is `{ offered, asked, step, card, view, look, out }` while the shell is playing and null otherwise:
//   offered, asked   the rule's own (the plate is drawn while it is on offer and not yet asked for, and for a thumb also after)
//   step             `{ box }`, the place the room wants worked next, in level pixels (a box of no size is a point), when it is asked for
//   card             `{ entry, age }` while the card is up (`entry` a guide entry, `age` the seconds of the shell's clock it has been up), else null
//   view             the camera's corner, `{ x, y }`, in level pixels
//   look             the numbers of motion (`HINT`: `pulse`, `bob`, `bobRate`, `fade`, `cardFor`), which are the panel's
//   out              an object this fills with what it drew: `{ plate, card, marker, at, plateBox, cardBox, view }` (`marker` is 'over', 'edge' or null)
// `ui.clock` is the shell's clock, which pulses the plate and bobs the marker; `ui.motion` multiplies all three (nought: the plate does not pulse,
// the marker stands, the card cuts); `ui.controls` is what the walls are handed, so that the words are the ones of the way the player plays.
import { C, see } from './palette.js';
import { drawText, textWidth } from './font.js';
import { drawLesson, wordsOf } from './pictures/guide.js';
import { button, middle } from './settings-screen.js';

const meets = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

// The plate: HINT and the key that asks (H, LB on a pad), or HINT alone for a thumb, which is a target 40 by 38 of the readouts' pixels.
function drawPlate(ctx, ui, L, targets) {
  const { look, out } = ui.hint;
  const show = ui.controls?.show ?? (ui.touch ? 'thumbs' : 'keys');
  const key = show === 'pad' ? 'LB' : ui.touch ? '' : 'H';
  const say = key ? `HINT ${key}` : 'HINT';
  const w = ui.touch ? L.hintTouchW : textWidth(say) + 10;
  const h = ui.touch ? L.hintTouchH : L.hintH;
  const x = L.hintX;
  const y = L.hintY;
  // A gentle pulse of the plate's rim, by the shell's clock and the motion setting: still, it stands at full.
  const m = ui.motion ?? 1;
  const beat = 0.5 - 0.5 * Math.cos(ui.clock * Math.PI * 2 * look.pulseRate);
  const a = 1 - look.pulse * m * beat;
  button(ctx, x, y, w, h, false);
  ctx.fillStyle = see(C.yellow, a.toFixed(3));
  ctx.fillRect(x, y, w, 1);
  ctx.fillRect(x, y + h - 1, w, 1);
  ctx.fillRect(x, y, 1, h);
  ctx.fillRect(x + w - 1, y, 1, h);
  const ty = y + middle(h);
  drawText(ctx, say, x + Math.floor((w - textWidth(say)) / 2), ty, key ? C.silver : C.yellow);
  if (key) drawText(ctx, key, x + Math.floor((w - textWidth(say)) / 2) + textWidth('HINT '), ty, C.yellow);
  out.plate = true;
  const box = { x, y, w, h };
  out.plateBox = { ...box };
  if (ui.touch) {
    // A thumb's target is 38 of these pixels each way at the least (48 CSS pixels at 667 by 375 is 35, 37 with a notch at the side).
    const t = { x: x - 2, y: y - L.hintTargetUp, w: w + 4, h: L.hintTargetH };
    targets.push({ on: { hint: true }, ...t });
  } else targets.push({ on: { hint: true }, x: x - 2, y: y - 2, w: w + 4, h: h + 4 });
  return box;
}

// The card: the entry's lesson at the left, moving by the shell's clock, its name and its words, centred under the readouts.
function drawCard(ctx, ui, L) {
  const { card, look } = ui.hint;
  const entry = card.entry;
  const show = ui.controls?.show ?? (ui.touch ? 'thumbs' : 'keys');
  const lines = wordsOf(entry, show);
  const textW = Math.max(textWidth(entry.say), ...lines.map((s) => textWidth(s)));
  const lessonW = entry.lesson ? L.cardLesson : 0;
  const w = L.cardPad * 2 + (lessonW ? lessonW + L.cardGap : 0) + textW;
  const h = Math.max(L.cardPad * 2 + 11 + lines.length * 8 - 3, lessonW ? L.cardPad * 2 + 34 : 0);
  const x = Math.round((ctx.canvas.width - w) / 2);
  const y = L.cardY;
  // It goes by fading over `fade` seconds scaled by the motion setting; with motion still it cuts.
  const m = ui.motion ?? 1;
  const span = look.fade * m;
  const left = look.cardFor - card.age;
  const alpha = span > 0 && left < span ? Math.max(0, left / span) : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = see(C.night, 0.98);
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = C.slate;
  ctx.fillRect(x, y, w, 1);
  ctx.fillRect(x, y + h - 1, w, 1);
  ctx.fillRect(x, y, 1, h);
  ctx.fillRect(x + w - 1, y, 1, h);
  let tx = x + L.cardPad;
  if (lessonW) {
    drawLesson(ctx, entry.lesson, x + L.cardPad, y + L.cardPad, ui.clock ?? 0, ui.controls, ui.touch === true);
    tx += lessonW + L.cardGap;
  }
  drawText(ctx, entry.say, tx, y + L.cardPad, C.yellow);
  lines.forEach((line, n) => drawText(ctx, line, tx, y + L.cardPad + 11 + n * 8, C.white));
  ctx.restore();
  ui.hint.out.card = true;
  ui.hint.out.cardBox = { x, y, w, h };
  return { x, y, w, h };
}

// A triangle, whole pixels: its tip at (tx, ty), pointing along (dx, dy), `len` long and `half` wide each side at its base, filled and outlined in ink.
// One that points a way at a slant is a good deal longer than it is wide (the edge's arrow): one nearly as wide as it is long has three corners
// alike, and its longest side reads as its base whichever way it was drawn (tools/settings.mjs holds the arrow to it).
function triangle(ctx, tx, ty, dx, dy, len, half, fill) {
  const bx = tx - dx * len;
  const by = ty - dy * len;
  const px = -dy;
  const py = dx;
  const A = [tx, ty];
  const B = [bx + px * half, by + py * half];
  const D = [bx - px * half, by - py * half];
  const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const lit = (x, y) => {
    const r = [x + 0.5, y + 0.5];
    const s1 = side(A, B, r);
    const s2 = side(B, D, r);
    const s3 = side(D, A, r);
    return (s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0);
  };
  const x0 = Math.floor(Math.min(A[0], B[0], D[0])) - 1;
  const x1 = Math.ceil(Math.max(A[0], B[0], D[0])) + 1;
  const y0 = Math.floor(Math.min(A[1], B[1], D[1])) - 1;
  const y1 = Math.ceil(Math.max(A[1], B[1], D[1])) + 1;
  const rows = [];
  for (let y = y0; y <= y1; y++) {
    const row = [];
    for (let x = x0; x <= x1; x++) row.push(lit(x, y));
    rows.push(row);
  }
  const at = (r, c) => rows[r]?.[c] === true;
  const run = (color, want) => {
    ctx.fillStyle = color;
    rows.forEach((row, r) => {
      let from = -1;
      for (let c = 0; c <= row.length; c++) {
        const on = c < row.length && want(r, c);
        if (on && from < 0) from = c;
        else if (!on && from >= 0) {
          ctx.fillRect(x0 + from, y0 + r, c - from, 1);
          from = -1;
        }
      }
    });
  };
  const near = (r, c) => at(r, c) || at(r - 1, c) || at(r + 1, c) || at(r, c - 1) || at(r, c + 1) || at(r - 1, c - 1) || at(r - 1, c + 1) || at(r + 1, c - 1) || at(r + 1, c + 1);
  run(C.ink, near);
  run(fill, at);
}

// Where a ray from the middle of the view in direction (dx, dy) leaves the box `e`, as a place round its edge; and the place at a distance round it.
function around(e) {
  const W = e.x1 - e.x0;
  const H = e.y1 - e.y0;
  const P = 2 * (W + H);
  const cx = (e.x0 + e.x1) / 2;
  const cy = (e.y0 + e.y1) / 2;
  const at = (t) => {
    t = ((t % P) + P) % P;
    if (t < W) return { x: Math.round(e.x0 + t), y: e.y0 };
    t -= W;
    if (t < H) return { x: e.x1, y: Math.round(e.y0 + t) };
    t -= H;
    if (t < W) return { x: Math.round(e.x1 - t), y: e.y1 };
    t -= W;
    return { x: e.x0, y: Math.round(e.y1 - t) };
  };
  const along = (dx, dy) => {
    const kx = dx > 0 ? (e.x1 - cx) / dx : dx < 0 ? (e.x0 - cx) / dx : Infinity;
    const ky = dy > 0 ? (e.y1 - cy) / dy : dy < 0 ? (e.y0 - cy) / dy : Infinity;
    const k = Math.min(kx, ky);
    const x = cx + dx * k;
    const y = cy + dy * k;
    // The distance round, clockwise from the top left corner.
    if (ky <= kx) return dy < 0 ? x - e.x0 : W + H + (e.x1 - x);
    return dx > 0 ? W + (y - e.y0) : 2 * W + H + (e.y1 - y);
  };
  return { P, at, along };
}

// The marker: a chevron a few pixels over the place when it is in the view and clear of the readouts, else an arrow at the view's edge pointing
// towards it, kept off the readouts' band and the plate, the card and (for a thumb) its buttons.
function drawMarker(ctx, ui, L, keep) {
  const { step, view, look, out } = ui.hint;
  const b = step.box;
  out.view = { x: view.x, y: view.y };
  const px = Math.round(b.x + (b.w ?? 0) / 2 - view.x);
  const py = Math.round(b.y - view.y);
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const m = ui.motion ?? 1;
  const bob = Math.round(Math.sin(ui.clock * Math.PI * 2 * look.bobRate) * look.bob * m);
  const here = px >= L.hintOverX && px < W - L.hintOverX && py >= L.hintOverTop && py < H - L.hintOverFoot;
  if (here) {
    // The chevron's tip stands `gap` over the place, bobbing on the shell's clock.
    triangle(ctx, px, py - L.hintGap + bob, 0, 1, 6, 5, C.yellow);
    out.marker = 'over';
    out.at = { x: px, y: py };
    return;
  }
  // Towards the place from the middle of the view (a place under the band at the top is towards the top).
  const cx = W / 2;
  const cy = H / 2;
  let dx = px - cx;
  let dy = py - cy;
  const n = Math.hypot(dx, dy) || 1;
  dx /= n;
  dy /= n;
  const ring = around({ x0: L.hintEdgeX0, y0: L.hintEdgeY0, x1: L.hintEdgeX1, y1: L.hintEdgeY1 });
  const t0 = ring.along(dx, dy);
  // The nearest place round the edge, from there either way, that no plate, card or button covers.
  const half = L.hintArrow;
  let spot = ring.at(t0);
  for (let k = 0; k * 3 < ring.P; k++) {
    const options = k === 0 ? [0] : [k * 3, -k * 3];
    const free = options.map((o) => ring.at(t0 + o)).find((s) => !keep.some((r) => meets({ x: s.x - half, y: s.y - half, w: 2 * half + 1, h: 2 * half + 1 }, r)));
    if (free) {
      spot = free;
      break;
    }
  }
  // It nudges a pixel or two in the way it points, on the same clock.
  const nx = spot.x + Math.round(dx * bob);
  const ny = spot.y + Math.round(dy * bob);
  triangle(ctx, nx + Math.round(dx * L.hintArrowLen * 0.5), ny + Math.round(dy * L.hintArrowLen * 0.5), dx, dy, L.hintArrowLen, L.hintArrowHalf, C.yellow);
  out.marker = 'edge';
  out.at = { x: spot.x, y: spot.y };
}

// All of it, after the readouts: the plate while the hint is on offer and not asked for; once it is asked for, the card (while it has time) and the marker.
// Gives nothing back but what it records: `ui.hint.out`, and the plate's target in `targets`.
export function drawHint(ctx, ui, L, targets) {
  const h = ui.hint;
  if (!h || !h.offered) return;
  const keep = [];
  if (ui.touch) keep.push(...L.hintKeepOut);
  // The plate goes at the ask on keys and a pad (H and LB bring the card back); a thumb has nothing else to bring it with, so for thumbs it stays, a target, while the hint is asked for.
  if (!h.asked || ui.touch) keep.push(drawPlate(ctx, ui, L, targets));
  if (!h.asked) return;
  if (h.card && h.card.entry && h.card.age < h.look.cardFor) keep.push(drawCard(ctx, ui, L));
  if (h.step) drawMarker(ctx, ui, L, keep);
}

