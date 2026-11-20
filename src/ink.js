// The ink: a one-pixel dark line round everything drawn in front of the liquid, so the
// platforms, the parts and the player stand off what is behind them. It is made with rectangles
// alone, never by reading pixels back.
//
// What moves is drawn twice: once through `inked(ctx)`, which draws in `C.ink` each opaque
// rectangle grown by a pixel to each side (a plus, so a lone pixel gets a small cross and a long
// run a rounded end), and then for real over it. So all the ink of a thing lies under all of its
// stuff, and the ink shows only where the thing ends. Translucent rectangles are light or haze,
// not stuff, and draw no ink; nor does a `drawImage`, since a sprite copied whole is inked when it
// is painted (`inked` works on its canvas too). What is light rather than stuff, a flame, a spark,
// a glint, the stage simply does not send through the ink pass, or the picture skips it when
// `view.inking` is set. The ink of each thing is gathered and drawn at the end of its pass, with
// as few rectangles as draw the same pixels (see `inked`), and a sprite's as its outline.
//
// What never moves, the tiles, is inked once onto the tiles' canvas by `paintInk`, before the
// tiles' own art, so the art covers whatever of the ink falls on it.

import { TILE, ROCK, METAL, DRAINPIT } from './level.js';
import { C } from './palette.js';

// Whether a colour is opaque, worked out once for each colour ever handed in: a `#rrggbb` is, an
// `rgba(...)` or `hsla(...)` with an alpha under 1 is not.
const OPAQUE = new Map();
function opaque(style) {
  let got = OPAQUE.get(style);
  if (got !== undefined) return got;
  got = true;
  if (typeof style !== 'string') got = false;
  else if (/^(rgba|hsla)\(/.test(style)) got = Number(style.slice(style.lastIndexOf(',') + 1, -1)) >= 1;
  else if (/^#[0-9a-f]{8}$/i.test(style)) got = style.slice(7).toLowerCase() === 'ff';
  OPAQUE.set(style, got);
  return got;
}

// One wrapper a context, made the first time it is asked for and kept, so a frame makes none; and
// the wrappers, so a sprite can be told it is being inked.
const WRAPS = new WeakMap();
const WRAPPERS = new WeakSet();

// A stand-in for `ctx` that draws the ink of whatever is drawn on it, and nothing else. It draws
// nothing as it is handed rectangles: it keeps them, and `flush()` draws the ink of all it has
// been handed since the last, so a thing's ink pass is ended with a flush before the thing is
// drawn for real. Kept so, the ink of a thing is worked out whole, and each pixel of it is drawn
// with as few rectangles as it can be: none where it would land off the canvas or wholly under
// one of the thing's own opaque rectangles (its real fill covers it), none twice, and those of
// one width stacked, or of one height side by side, drawn as one. The pixels are those of every
// rectangle grown by its plus, to the last one. `ox` and `oy` are where the real context's origin
// is on its canvas when it is handed over: the wrapper keeps its translations from there.
export function inked(ctx, ox = 0, oy = 0) {
  let w = WRAPS.get(ctx);
  if (!w) {
    w = wrap(ctx);
    WRAPS.set(ctx, w);
    WRAPPERS.add(w);
  }
  w.from(ox, oy);
  return w;
}

function wrap(ctx) {
  let style = C.ink;
  let solid = true;
  let tx = 0;
  let ty = 0;
  const stack = [];
  // The thing's opaque rectangles, which its real fill will cover, and the ink it wants, each four
  // numbers to a rectangle on the canvas, kept from one thing to the next so a frame makes no lists.
  const cover = [];
  const ink = [];
  const put = (list, x, y, wd, ht) => list.push(x + tx, y + ty, wd, ht);
  const w = {
    get canvas() {
      return ctx.canvas;
    },
    get fillStyle() {
      return style;
    },
    set fillStyle(s) {
      style = s;
      solid = opaque(s);
    },
    from(x, y) {
      tx = x;
      ty = y;
      stack.length = 0;
    },
    fillRect(x, y, wd, ht) {
      if (!solid || wd <= 0 || ht <= 0) return;
      put(cover, x, y, wd, ht);
      put(ink, x - 1, y, wd + 2, ht);
      put(ink, x, y - 1, wd, ht + 2);
    },
    // A sprite in opaque colours is inked as its outline, worked out once for it: the few
    // rectangles of its silhouette grown by a pixel each way, and the rectangles it covers.
    sprite(rows, x, y, flip, key) {
      if (!opaqueKey(key)) return false;
      const o = outlineOf(rows, flip);
      for (let i = 0; i < o.cover.length; i += 4) put(cover, x + o.cover[i], y + o.cover[i + 1], o.cover[i + 2], o.cover[i + 3]);
      for (let i = 0; i < o.ink.length; i += 4) put(ink, x + o.ink[i], y + o.ink[i + 1], o.ink[i + 2], o.ink[i + 3]);
      return true;
    },
    flush() {
      draw(ctx, cover, ink, tx, ty);
      cover.length = 0;
      ink.length = 0;
    },
    // A copied sprite carries its own ink, and clearing is not the ink pass's to do.
    drawImage() {},
    clearRect() {},
    save() {
      stack.push(tx, ty);
      ctx.save();
    },
    restore() {
      if (stack.length) {
        ty = stack.pop();
        tx = stack.pop();
      }
      ctx.restore();
    },
    translate(x, y) {
      tx += x;
      ty += y;
      ctx.translate(x, y);
    },
  };
  return w;
}

// For `sprite` in src/pictures/common.js: when `ctx` is an ink pass, the sprite is handed to it
// whole, and true is given back if it took it.
export const inkSprite = (ctx, rows, x, y, flip, key) => WRAPPERS.has(ctx) && ctx.sprite(rows, x, y, flip, key);

// Whether every colour of a sprite's key is opaque. A key is a handful of colours, so it is
// simply looked through each time rather than kept.
function opaqueKey(key) {
  if (typeof key === 'string') return opaque(key);
  for (const k in key) if (!opaque(key[k])) return false;
  return true;
}

// Strikes out every box of a long list that is the same as one before it. A short one is left
// to the slower tests, which find these too.
function once(list) {
  if (list.length < 256) return;
  const had = new Set();
  for (let i = 0; i < list.length; i += 4) {
    if (!list[i + 2]) continue;
    const key = `${list[i]},${list[i + 1]},${list[i + 2]},${list[i + 3]}`;
    if (had.has(key)) list[i + 2] = 0;
    else had.add(key);
  }
}

// Joins boxes that are one rectangle together, `across` 0 for those in the same columns, one over
// the other, and 1 for those in the same rows, side by side. Says whether it joined any.
function join(ink, live, across) {
  const x = across ? 1 : 0;
  const y = 1 - x;
  live.sort((a, b) => ink[a + x] - ink[b + x] || ink[a + x + 2] - ink[b + x + 2] || ink[a + y] - ink[b + y]);
  let joined = false;
  let a = -1;
  for (const b of live) {
    if (a >= 0 && ink[a + x] === ink[b + x] && ink[a + x + 2] === ink[b + x + 2] && ink[b + y] <= ink[a + y] + ink[a + y + 2]) {
      ink[a + y + 2] = Math.max(ink[a + y] + ink[a + y + 2], ink[b + y] + ink[b + y + 2]) - ink[a + y];
      ink[b + 2] = 0;
      joined = true;
    } else a = b;
  }
  if (joined) {
    let k = 0;
    for (const i of live) if (ink[i + 2]) live[k++] = i;
    live.length = k;
  }
  return joined;
}

// Whether box a, four numbers at `i` in `p`, lies wholly inside box b at `j` in `q`.
const inside = (p, i, q, j) => p[i] >= q[j] && p[i + 1] >= q[j + 1] && p[i] + p[i + 2] <= q[j] + q[j + 2] && p[i + 1] + p[i + 3] <= q[j + 1] + q[j + 3];

// The ink of one thing onto the real context, whose origin is at `tx`, `ty` on its canvas. A box
// is struck out (its width made nought) when it is off the canvas, inside an opaque rectangle of
// the thing, or inside another box of ink; then boxes that make one rectangle together are made
// it, until none do. A thing has tens of boxes, so each is simply set against each.
function draw(ctx, cover, ink, tx, ty) {
  const n = ink.length;
  if (!n) return;
  const cw = ctx.canvas.width;
  const ch = ctx.canvas.height;
  for (let i = 0; i < n; i += 4) if (ink[i] >= cw || ink[i + 1] >= ch || ink[i] + ink[i + 2] <= 0 || ink[i + 1] + ink[i + 3] <= 0) ink[i + 2] = 0;
  // The same box twice, as a sprite painted from dots draws it, is struck out first, in one pass.
  once(ink);
  once(cover);
  // A box of ink grown from a rectangle is three pixels long one way at least, so a smaller cover
  // holds none of those, and is not looked at.
  const big = [];
  for (let j = 0; j < cover.length; j += 4) if (cover[j + 2] >= 3 || cover[j + 3] >= 3) big.push(j);
  for (let i = 0; i < n; i += 4) {
    if (!ink[i + 2]) continue;
    for (const j of big) {
      if (cover[j + 2] && inside(ink, i, cover, j)) {
        ink[i + 2] = 0;
        break;
      }
    }
  }
  // Inside another box still standing; of two the same, the later goes. A thing of hundreds of
  // boxes is a sprite painted once from dots, where saving a rectangle buys nothing a frame and
  // setting each against each would cost seconds, so it is left to the joining.
  for (let i = 0; i < (n > 1024 ? 0 : n); i += 4) {
    if (!ink[i + 2]) continue;
    for (let j = 0; j < n; j += 4) {
      if (j === i || !ink[j + 2] || !inside(ink, i, ink, j)) continue;
      if (j > i && inside(ink, j, ink, i)) continue;
      ink[i + 2] = 0;
      break;
    }
  }
  // One rectangle of two: the same columns, touching or overlapping down, or the same rows across.
  // Sorted so that two that could be one lie next to each other, down and then across, until a
  // round joins none.
  const live = [];
  for (let i = 0; i < n; i += 4) if (ink[i + 2]) live.push(i);
  for (let round = 0, idle = 0; idle < 2 && live.length > 1; round++) idle = join(ink, live, round % 2) ? 0 : idle + 1;
  ctx.fillStyle = C.ink;
  for (let i = 0; i < n; i += 4) if (ink[i + 2]) ctx.fillRect(ink[i] - tx, ink[i + 1] - ty, ink[i + 2], ink[i + 3]);
}

// A sprite's outline, worked out the first time it is inked and kept on its rows: a sprite is a
// constant of its picture, so there are only ever as many of these as there are sprites, two
// ways round. `cover` is the sprite's pixels and `ink` its silhouette grown by a pixel up, down,
// left and right, each as row-runs stacked into rectangles where rows run alike, relative to
// where the sprite is drawn.
const OUTLINES = new WeakMap();
function outlineOf(rows, flip) {
  let both = OUTLINES.get(rows);
  if (!both) OUTLINES.set(rows, (both = [null, null]));
  const k = flip ? 1 : 0;
  if (both[k]) return both[k];
  const h = rows.length;
  const wd = Math.max(0, ...rows.map((r) => r.length));
  // The mask with a pixel of room all round, at (c + 1, r + 1).
  const W2 = wd + 2;
  const H2 = h + 2;
  const mask = new Uint8Array(W2 * H2);
  for (let r = 0; r < h; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) if (row[c] !== '.') mask[(r + 1) * W2 + (flip ? row.length - 1 - c : c) + 1] = 1;
  }
  const grown = new Uint8Array(W2 * H2);
  for (let r = 0; r < H2; r++)
    for (let c = 0; c < W2; c++) {
      const i = r * W2 + c;
      grown[i] = mask[i] || (c > 0 && mask[i - 1]) || (c < W2 - 1 && mask[i + 1]) || (r > 0 && mask[i - W2]) || (r < H2 - 1 && mask[i + W2]) ? 1 : 0;
    }
  const rows2 = boxes(grown, W2, H2);
  const fewest = cover2(grown, mask, W2, H2);
  both[k] = { cover: boxes(mask, W2, H2), ink: fewest.length < rows2.length ? fewest : rows2 };
  return both[k];
}

// The ink of a sprite as few rectangles as can be found: rectangles inside its grown silhouette,
// which may overlap, being all one colour, that between them reach every pixel of the silhouette
// that the sprite itself does not cover. Of the largest rectangles that fit (none of which can
// grow a pixel any way), the one that reaches most pixels not yet reached is taken, until all are.
// Worked out once a sprite, on a grid of a few hundred pixels.
function cover2(grown, mask, W2, H2) {
  // How many set pixels lie above and left of each corner, so that whether a box is all set is
  // one sum.
  const S = new Int32Array((W2 + 1) * (H2 + 1));
  for (let r = 0; r < H2; r++)
    for (let c = 0; c < W2; c++) S[(r + 1) * (W2 + 1) + c + 1] = grown[r * W2 + c] + S[r * (W2 + 1) + c + 1] + S[(r + 1) * (W2 + 1) + c] - S[r * (W2 + 1) + c];
  const full = (c0, r0, c1, r1) => c0 >= 0 && r0 >= 0 && c1 <= W2 && r1 <= H2 && S[r1 * (W2 + 1) + c1] - S[r0 * (W2 + 1) + c1] - S[r1 * (W2 + 1) + c0] + S[r0 * (W2 + 1) + c0] === (c1 - c0) * (r1 - r0);
  const fits = [];
  for (let r0 = 0; r0 < H2; r0++)
    for (let c0 = 0; c0 < W2; c0++) {
      if (!grown[r0 * W2 + c0]) continue;
      for (let r1 = r0 + 1; r1 <= H2 && full(c0, r0, c0 + 1, r1); r1++)
        for (let c1 = c0 + 1; c1 <= W2 && full(c0, r0, c1, r1); c1++) {
          if (full(c0 - 1, r0, c1, r1) || full(c0, r0 - 1, c1, r1) || full(c0, r0, c1 + 1, r1) || full(c0, r0, c1, r1 + 1)) continue;
          fits.push([c0, r0, c1, r1]);
        }
    }
  const want = new Uint8Array(W2 * H2);
  let left = 0;
  for (let i = 0; i < want.length; i++) if (grown[i] && !mask[i]) left += want[i] = 1;
  const out = [];
  while (left > 0) {
    let best = null;
    let most = 0;
    for (const f of fits) {
      let n = 0;
      for (let r = f[1]; r < f[3]; r++) for (let c = f[0]; c < f[2]; c++) n += want[r * W2 + c];
      if (n > most) [best, most] = [f, n];
    }
    if (!best) break;
    for (let r = best[1]; r < best[3]; r++) for (let c = best[0]; c < best[2]; c++) want[r * W2 + c] = 0;
    left -= most;
    out.push(best[0] - 1, best[1] - 1, best[2] - best[0], best[3] - best[1]);
  }
  return out;
}

// The set pixels of a grid as rectangles: the runs of each row, a run stacked onto the one above
// it where that has the same columns. Relative to the grid's corner less its pixel of room.
function boxes(grid, W2, H2) {
  const out = [];
  let open = new Map();
  for (let r = 0; r < H2; r++) {
    const next = new Map();
    for (let c = 0; c < W2; ) {
      if (!grid[r * W2 + c]) {
        c++;
        continue;
      }
      let e = c + 1;
      while (e < W2 && grid[r * W2 + e]) e++;
      const key = c * 4096 + e;
      const above = open.get(key);
      if (above !== undefined) {
        out[above + 3]++;
        next.set(key, above);
      } else {
        next.set(key, out.length);
        out.push(c - 1, r - 1, e - c, 1);
      }
      c = e;
    }
    open = next;
  }
  return out;
}

// What of the tiles is drawn solid, and so has a line round it. Glass is seen through, and a
// grate and a lip are too thin to want one.
const SOLID = new Set([ROCK, METAL, DRAINPIT]);
// Whether a tile has ink round it, for a picture that paints rock of its own (`art.rock` in src/draw.js).
export const inkOf = (t) => SOLID.has(t);

// Onto the tiles' canvas, before the tiles are: each solid tile with anything not solid round it
// is inked as a square a pixel bigger on every side. Its own art and its solid neighbours' then
// cover all of that but the pixel outside the edge, and the squares of two tiles meet at every
// corner, outer and inner, with no gap and nothing stray.
export function paintInk(x, at, size) {
  x.fillStyle = C.ink;
  for (let ty = 0; ty < size.h; ty++) {
    for (let tx = 0; tx < size.w; tx++) {
      if (!SOLID.has(at(tx, ty))) continue;
      let edge = false;
      for (let dy = -1; dy <= 1 && !edge; dy++) for (let dx = -1; dx <= 1 && !edge; dx++) edge = !SOLID.has(at(tx + dx, ty + dy));
      if (edge) x.fillRect(tx * TILE - 1, ty * TILE - 1, TILE + 2, TILE + 2);
    }
  }
}
