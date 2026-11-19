// What the pictures of the parts and the stage in `src/draw.js` all paint with: sprites drawn
// from rows of letters, lines of pixels, a hash for the look of things that must not move from
// one load to the next, the riveted plate a vessel is backed with, and the work lamp's lantern.
// It is not a kind of part, so `src/pictures/index.js` does not list it.
import { TILE, CELL } from '../level.js';
import { C, LIQUID } from '../palette.js';
import { inkSprite } from '../ink.js';

// Draws rows of letters as pixels, a run of one colour in a row as one rectangle. In the ink
// pass the whole sprite is handed over at once, to be inked as its outline.
export function sprite(ctx, rows, x, y, flip, key) {
  if (inkSprite(ctx, rows, x, y, flip, key)) return;
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    const n = row.length;
    for (let c = 0; c < n; ) {
      const ch = row[c];
      let e = c + 1;
      while (e < n && row[e] === ch) e++;
      if (ch !== '.') {
        ctx.fillStyle = typeof key === 'string' ? key : key[ch];
        ctx.fillRect(x + (flip ? n - e : c), y + r, e - c, 1);
      }
      c = e;
    }
  }
}

export const hash = (x, y) => ((Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 0) % 97;
// Whatever moves is drawn on a cell, because that is where it is solid.
export const snap = (v) => Math.round(v / CELL) * CELL;
export const fract = (v) => v - Math.floor(v);

export function canvasOf(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Whether a box in level pixels is on the screen this frame, which every picture asks before it
// draws: what is off the screen costs as much to draw as what is on it.
export const seen = (view, x, y, w, h) => x < view.x + view.w && x + w > view.x && y < view.y + view.h && y + h > view.y;

// A grid of tones, one a pixel of a box `pw` by `ph` whose corner is at (x0, y0) in the level, as
// rectangles: each run of one tone in a row merged with the same run in the rows under it, and
// each in its tone's colour, `colours[t]`. Tone 0 is nothing.
export function runs(tone, pw, ph, x0, y0, colours) {
  const rects = [];
  let open = new Map();
  for (let py = 0; py <= ph; py++) {
    const now = new Map();
    for (let px = 0; py < ph && px < pw; ) {
      const t = tone[py * pw + px];
      let e = px + 1;
      while (e < pw && tone[py * pw + e] === t) e++;
      if (t) {
        const at = px * 65536 + e * 16 + t;
        const r = open.get(at);
        if (r) r[3]++, open.delete(at);
        now.set(at, r ?? [x0 + px, y0 + py, e - px, 1, colours[t]]);
      }
      px = e;
    }
    for (const r of open.values()) rects.push(r);
    open = now;
  }
  return rects;
}

// The dark line round a field of frozen cells (`{ x, y, w, h, cells }`, in cells), as the ink is
// drawn round everything else in front of the water: each pixel outside the field with a pixel
// of it beside, above or under it, so a corner is cut as the ink's is. A field is seen through, so
// the ink pass, which skips what is seen through, does not draw it; the picture draws this under
// its field instead, worked out again only when the field's cells change. `gap(x, y)`, if given,
// leaves out the pixel of the level at (x, y), for a field that is breaking up.
const INK = [null, C.ink];
export function outline(f, gap = null) {
  const pw = f.w * CELL + 2;
  const ph = f.h * CELL + 2;
  const x0 = f.x * CELL - 1;
  const y0 = f.y * CELL - 1;
  const ice = (px, py) => px >= 0 && py >= 0 && px < pw - 2 && py < ph - 2 && f.cells[Math.floor(py / CELL) * f.w + Math.floor(px / CELL)] !== 0;
  const mark = new Uint8Array(pw * ph);
  for (let qy = 0; qy < ph; qy++) {
    for (let qx = 0; qx < pw; qx++) {
      const px = qx - 1;
      const py = qy - 1;
      if (ice(px, py) || !(ice(px - 1, py) || ice(px + 1, py) || ice(px, py - 1) || ice(px, py + 1))) continue;
      if (gap && gap(x0 + qx, y0 + qy)) continue;
      mark[qy * pw + qx] = 1;
    }
  }
  return runs(mark, pw, ph, x0, y0, INK);
}

// A line of pixels, for painting what is painted once: struts, legs, arcs.
export function line(x, x0, y0, x1, y1, colour, thick = 1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  x.fillStyle = colour;
  for (let i = 0; i <= n; i++) x.fillRect(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), thick, thick);
}

// The work lamp hung on a machine, so its light has something to come from.
export const LANTERN = ['.SSS.', 'SYYYS', 'SYWYS', 'SOYOS', '.SSS.'];
export const LANTERN_KEY = { S: C.steel, Y: C.yellow, W: C.white, O: C.orange };

// A vessel's back plate, a box in tiles: riveted panels, and a scale of marks up its side that
// the water is seen against, so how full it is is read from the water itself and not from
// anything made up.
export function plate(x, t) {
  const x0 = t.x * TILE;
  const y0 = t.y * TILE;
  const w = t.w * TILE;
  const h = t.h * TILE;
  x.fillStyle = C.deep;
  x.fillRect(x0, y0, w, h);
  x.fillStyle = C.brick;
  for (let px = x0 + 16; px < x0 + w; px += 16) x.fillRect(px, y0, 1, h);
  for (let py = y0 + 16; py < y0 + h; py += 16) x.fillRect(x0, py, w, 1);
  x.fillStyle = C.slate;
  for (let px = x0 + 16; px < x0 + w; px += 16) for (let py = y0 + 3; py < y0 + h; py += 8) x.fillRect(px + 1, py, 1, 1);
  for (let py = y0 + h - 2; py > y0 + 1; py -= 4) {
    const long = (y0 + h - py - 2) % 16 === 0;
    x.fillStyle = long ? C.steel : C.slate;
    x.fillRect(x0 + w - (long ? 6 : 4), py, long ? 5 : 3, 1);
  }
}

// The mark on a vessel that wants one liquid (`wants` on the entry, src/parts/liquids.js): a dark
// plate nine pixels square with the liquid's shape on it in the liquid's own tones (`LIQUID`), a
// drop for water, a diamond for yellow and a disc for green, so that it is told by its shape and not
// by its colour alone, and by being there at all: a vessel that wants nothing has no plate. `B` is
// the liquid's body and `H` the pale band of it, one lit pixel down the shape's left. The plate is
// a rectangle and a row of runs a row of the shape, about fifteen of them.
const MARKS = {
  water: ['....B....', '...BBB...', '..HBBBB..', '..HBBBB..', '.HBBBBBB.', '.HBBBBBB.', '..BBBBB..'],
  yellow: ['....B....', '...HBB...', '..HBBBB..', '.HBBBBBB.', '..BBBBB..', '...BBB...', '....B....'],
  green: ['..BBBBB..', '.HBBBBBB.', '.HBBBBBB.', '.BBBBBBB.', '.BBBBBBB.', '.BBBBBBB.', '..BBBBB..'],
};
export function wantsPlate(ctx, wants, x, y) {
  const liquid = LIQUID[wants];
  if (!liquid) return;
  ctx.fillStyle = C.night;
  ctx.fillRect(x, y, 9, 9);
  sprite(ctx, MARKS[wants], x, y + 1, false, { B: liquid.body, H: liquid.band });
}
// What a vessel's picture says of the states a player must tell apart, when it has a plate: wanting
// one liquid against wanting any, and each liquid against another. For `pairs` in the picture.
export const wantsPairs = [
  { name: 'wants green and wants any', a: (v) => void (v.wants = undefined), b: (v) => void (v.wants = 'green') },
  { name: 'wants green and wants yellow', a: (v) => void (v.wants = 'green'), b: (v) => void (v.wants = 'yellow') },
  { name: 'wants green and wants water', a: (v) => void (v.wants = 'green'), b: (v) => void (v.wants = 'water') },
];

// A box in tiles as a box in level pixels.
export const inTiles = (x, y, w, h) => ({ x: x * TILE, y: y * TILE, w: w * TILE, h: h * TILE });
// A square in level pixels about a point.
export const around = (x, y, r) => ({ x: x - r, y: y - r, w: r * 2, h: r * 2 });

// Lends every picture's own numbers for one module (`knobs[module]` in each) to that module's
// knob object, under the names the pictures give them, so the tuning panel finds each where it
// always was. Each is lent as a property that reads and writes the picture's own: a number
// changed through the panel is changed where the picture reads it, and an object is the very
// object the picture holds. Two knobs of one name would be one shadowing the other, so they are
// refused by name. The pictures are handed in, not imported, so that this file stays one the
// pictures themselves can import.
export function lend(target, pictures, module) {
  for (const [kind, picture] of Object.entries(pictures)) {
    const own = picture?.knobs?.[module];
    if (!own) continue;
    for (const key of Object.keys(own)) {
      if (Object.hasOwn(target, key)) throw new Error(`the ${kind} picture's knob ${module}.${key} is already there`);
      Object.defineProperty(target, key, {
        enumerable: true,
        get: () => own[key],
        set: (v) => void (own[key] = v),
      });
    }
  }
  return target;
}
