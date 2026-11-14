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
// `view.inking` is set.
//
// What never moves, the tiles, is inked once onto the tiles' canvas by `paintInk`, before the
// tiles' own art, so the art covers whatever of the ink falls on it.

import { TILE, W, H, ROCK, METAL, DRAINPIT } from './level.js';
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

// One wrapper a context, made the first time it is asked for and kept, so a frame makes none.
const WRAPS = new WeakMap();

// A stand-in for `ctx` that draws the ink of whatever is drawn on it, and nothing else.
export function inked(ctx) {
  let w = WRAPS.get(ctx);
  if (w) return w;
  let style = C.ink;
  let solid = true;
  w = {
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
    fillRect(x, y, wd, ht) {
      if (!solid || wd <= 0 || ht <= 0) return;
      ctx.fillStyle = C.ink;
      ctx.fillRect(x - 1, y, wd + 2, ht);
      ctx.fillRect(x, y - 1, wd, ht + 2);
    },
    // A copied sprite carries its own ink, and clearing is not the ink pass's to do.
    drawImage() {},
    clearRect() {},
    save: () => ctx.save(),
    restore: () => ctx.restore(),
    translate: (x, y) => ctx.translate(x, y),
  };
  WRAPS.set(ctx, w);
  return w;
}

// What of the tiles is drawn solid, and so has a line round it. Glass is seen through, and a
// grate and a lip are too thin to want one.
const SOLID = new Set([ROCK, METAL, DRAINPIT]);

// Onto the tiles' canvas, before the tiles are: each solid tile with anything not solid round it
// is inked as a square a pixel bigger on every side. Its own art and its solid neighbours' then
// cover all of that but the pixel outside the edge, and the squares of two tiles meet at every
// corner, outer and inner, with no gap and nothing stray.
export function paintInk(x, at) {
  x.fillStyle = C.ink;
  for (let ty = 0; ty < H; ty++) {
    for (let tx = 0; tx < W; tx++) {
      if (!SOLID.has(at(tx, ty))) continue;
      let edge = false;
      for (let dy = -1; dy <= 1 && !edge; dy++) for (let dx = -1; dx <= 1 && !edge; dx++) edge = !SOLID.has(at(tx + dx, ty + dy));
      if (edge) x.fillRect(tx * TILE - 1, ty * TILE - 1, TILE + 2, TILE + 2);
    }
  }
}
