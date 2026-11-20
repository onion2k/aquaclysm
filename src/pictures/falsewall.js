// What is seen of a false wall: rock, and nothing else, until the player is in it. Its whole box, and a tile
// round it, is painted once as the level's own rock is painted (the stage hands the painting to the picture,
// `art.rock`, so that rock is drawn by one thing), with the box taken as rock, so that it is lit and shaded as the
// rock beside it is and has no seam; and it is copied over everything in front of the liquid, the hatches and the
// gems inside, in one copy a frame. Its depth is the highest there is, and it has no ink of its own.
//
// The tell is a damp stain over the way in, from the lintel down, three streaks, and a drop that forms at the
// lintel and runs down the face about every `wallDrip` seconds, by the picture's clock: dark on the rock in the
// cave, on the stone in the sun. It is painted into the cover, so that it goes with it.
//
// Found, the cover dissolves over `wallFade` seconds of the game's clock, a dither of one pixel that thins in
// `FRAMES` steps, each step a canvas painted once. With motion still it is cut at once, and the drop hangs still.
// It gives no light of its own, and keeps the stage's mushrooms and chains out of its box.
import { C } from '../palette.js';
import { TILE, HATCH } from '../levels/grid.js';
import { sunny } from '../places.js';
import { canvasOf, seen } from './common.js';

// Its numbers of the drawing, lent to `DRAW` in src/draw.js: how long the cover takes to dissolve, in seconds of
// the game's clock; how often a drop forms; how long it takes to form and then to fall, in seconds.
const DRAW = { wallFade: 0.8, wallDrip: 4.2, wallDripForm: 0.9, wallDripFall: 0.45 };

// How many canvases the dissolve is, the last of them nothing at all, and the order its pixels go in.
const FRAMES = 8;
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

export default {
  knobs: { picture: DRAW },
  // The highest there is, over the gems at 30 and everything else in front.
  depth: 100,
  paint(art, part, level, place) {
    const box = { x: part.x, y: part.y, w: part.w, h: part.h };
    const cover = canvasOf((box.w + 2) * TILE, (box.h + 2) * TILE);
    const at = art.rock(cover.getContext('2d'), box, 1);
    const x0 = at.x;
    const y0 = at.y;
    const way = wayIn(place, box);
    const lit = sunny(level, box.x + (way?.x ?? 0), box.y + (way?.y ?? 0));
    const cx = cover.getContext('2d');
    const stain = lit ? C.stoneShade : C.night;
    if (way) paintStain(cx, way, box, stain);
    // The frames of the dissolve: the cover, then the cover with more and more of its pixels cleared.
    const frames = [cover];
    for (let k = 1; k < FRAMES; k++) {
      const f = canvasOf(cover.width, cover.height);
      const fx = f.getContext('2d');
      fx.drawImage(cover, 0, 0);
      const from = (k * 16) / FRAMES;
      for (let py = 0; py < f.height; py++) {
        for (let px = 0; px < f.width; ) {
          if (BAYER[py % 4][px % 4] >= from) {
            px++;
            continue;
          }
          let e = px + 1;
          while (e < f.width && BAYER[py % 4][e % 4] < from) e++;
          fx.clearRect(px, py, e - px, 1);
          px = e;
        }
      }
      frames.push(f);
    }
    // Where the drop forms and runs, from the lintel down the middle streak, in level pixels.
    const drip = way ? { x: x0 + way.px + Math.floor(way.pw / 2), top: y0 + way.py + 4, run: way.ph - 5, lit } : null;
    return { x: x0, y: y0, w: cover.width, h: cover.height, frames, drip };
  },
  front(ctx, part, game, view) {
    if (view.inking) return;
    const own = view.own;
    if (!own.frames) return;
    const k = steps(part, game, view);
    if (k >= FRAMES) return;
    if (!seen(view, own.x, own.y, own.w, own.h)) return;
    ctx.drawImage(own.frames[k], own.x, own.y);
    if (!part.found && own.drip) drawDrop(ctx, own.drip, view);
  },
  // Nothing grows or hangs in its box: they would be lit through the cover.
  keep(part) {
    const b = { x: part.x * TILE, y: part.y * TILE, w: part.w * TILE, h: part.h * TILE };
    return { mushrooms: [b], chains: [b] };
  },
};

// How far the cover has dissolved: 0 whole, FRAMES gone. Not found, whole; found, by the game's clock over
// `wallFade`, and gone at once with motion still.
function steps(part, game, view) {
  if (!part.found) return 0;
  if (!(view.motion > 0) || !(DRAW.wallFade > 0)) return FRAMES;
  return Math.max(0, Math.min(FRAMES, Math.floor(((game.time - part.foundAt) / DRAW.wallFade) * FRAMES)));
}

// The way in on the face of the box: the bounding box in pixels, relative to the cover's corner after its margin
// ({ px, py, pw, ph }) and in tiles ({ x, y }, the first tile), of the box's hatch tiles; null for none.
function wayIn(place, box) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -1;
  let y1 = -1;
  for (let ty = box.y; ty < box.y + box.h; ty++)
    for (let tx = box.x; tx < box.x + box.w; tx++) {
      if (place.at(tx, ty) !== HATCH) continue;
      x0 = Math.min(x0, tx);
      y0 = Math.min(y0, ty);
      x1 = Math.max(x1, tx);
      y1 = Math.max(y1, ty);
    }
  if (x1 < 0) return null;
  return { x: x0 - box.x, y: y0 - box.y, px: (x0 - box.x + 1) * TILE, py: (y0 - box.y + 1) * TILE, pw: (x1 - x0 + 1) * TILE, ph: (y1 - y0 + 1) * TILE };
}

// The stain: a band under the lintel a checker of pixels, wider than the way in by two on each side, and three
// streaks running down the face from it, each ending in a thinning dither, on the cover's own canvas.
function paintStain(x, way, box, colour) {
  const left = way.px - 2;
  const wide = way.pw + 4;
  x.fillStyle = colour;
  for (let r = 0; r < 4; r++) for (let c = 0; c < wide; c++) if ((c + r) % 2 === 0 || r === 0) x.fillRect(left + c, way.py + r, 1, 1);
  const streaks = [
    [Math.floor(wide * 0.2), 9],
    [Math.floor(wide * 0.5), Math.min(way.ph - 3, 14)],
    [Math.floor(wide * 0.8), 6],
  ];
  for (const [c, len] of streaks) {
    x.fillRect(left + c, way.py + 4, 1, len);
    for (let r = len; r < len + 4; r += 2) x.fillRect(left + c + (r % 4 === 0 ? 0 : 1), way.py + 4 + r, 1, 1);
  }
}

// The drop: it swells at the lintel for `wallDripForm` seconds, then falls its run in `wallDripFall`, and the
// rest of the period it is not there. With motion still it hangs, as it is just before it lets go.
function drawDrop(ctx, drip, view) {
  const wet = drip.lit ? C.sky : C.cyan;
  let y;
  let big;
  if (!(view.motion > 0)) {
    y = drip.top;
    big = true;
  } else {
    const t = view.clock % DRAW.wallDrip;
    if (t < DRAW.wallDripForm) {
      y = drip.top;
      big = t > DRAW.wallDripForm * 0.6;
    } else if (t < DRAW.wallDripForm + DRAW.wallDripFall) {
      y = drip.top + Math.round(((t - DRAW.wallDripForm) / DRAW.wallDripFall) * drip.run);
      big = false;
    } else return;
  }
  ctx.fillStyle = wet;
  ctx.fillRect(drip.x, y, 1, big ? 2 : 1);
  if (big) {
    ctx.fillStyle = C.white;
    ctx.fillRect(drip.x, y, 1, 1);
  }
}
