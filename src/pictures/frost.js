// What is seen of the freeze tool: the frost it makes, the pulse of cold that makes it, and its
// charges on the readouts. Frost is drawn as the player's own ice, of a piece with the ice laid in
// a level but paler, a rime of white along its open faces, crystals of rime caught in it, and a
// little of what is behind it let through. Its age shows: in the last seconds before it thaws it
// crazes, a crack at a time, and its rime goes; while it thaws it is wet, and the ring of cells
// that goes next is the brightest. Where the flame is on it, a sheen of water. Every part of it is
// drawn from each pulse's own cells, so a hole melted in it is a hole in the picture. Its rule is
// in `src/parts/frost.js`.
import { CELL } from '../level.js';
import { C } from '../palette.js';
import { hash, seen, sprite } from './common.js';
import rule, { FROST } from '../parts/frost.js';

// Its lights, kept here and lent to `LIGHTS` in src/lights.js, where the tuning panel finds them: a
// pale cold glow in each pulse's frost, as strong as there is frost left; a flash of cold where a
// pulse is thrown, gone as its ring is; and a warm one where the flame is melting it.
const LIGHTS = {
  frostIce: { radius: 26, strength: 0.45, shadow: 0, rgb: [0.75, 0.95, 1] },
  frostPulse: { radius: 46, strength: 1.1, shadow: 0, rgb: [0.6, 0.95, 1] },
  frostMelt: { radius: 28, strength: 0.6, shadow: 0, rgb: [1, 0.7, 0.4], cells: 40 },
};
// Its numbers of the drawing, lent to `DRAW` in src/draw.js likewise: how many seconds before its
// thaw the frost begins to craze, in that many steps, and how long the ring of a pulse runs out.
const DRAW = {
  frostAging: 6,
  frostRing: 0.4,
};

// A palette colour with some of what is behind it let through, so frost is seen into.
const see = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
// What each pixel of the frost is:
//   1      the rime along a face open above, and down its open left side
//   2      the band under the rime
//   3, 4   the body, and deeper in
//   5      its foot, where it is open below
//   6      a crystal of rime caught in the body
//   7      a crack, as it nears its thaw
//   8      the wet body while it thaws
//   9      the ring of cells that thaws next
//   10     its open right side, in shade
// It is paler than the ice laid in a level, silver and white where that is cyan and blue, and
// less seen through, so that it reads against the bright water it is made of; and rimmed in the
// dark at its foot and its shaded side, so that it reads as a thing and not as a sheen.
const TONE = [null, C.white, see(C.white, 0.85), see(C.silver, 0.85), see(C.cyan, 0.7), see(C.navy, 0.9), C.white, see(C.navy, 0.85), see(C.sky, 0.7), see(C.white, 0.85), see(C.steel, 0.9)];
const SHEEN = see(C.white, 0.2);
const WARM = see(C.white, 0.4);
const HOT = see(C.white, 0.55);

// The frost's body as rectangles, worked out again only when its cells change or it passes into
// another step of its age: each run of one tone in a row of pixels merged with the same run in the
// rows under it. Kept for each pulse's field.
const DRAWN = new WeakMap();

// How far through its life a pulse is, as the picture tells it: 0 while it is fresh, then each of
// `frostAging` steps as its thaw nears, then thawing.
function ageOf(u, time) {
  const age = time - u.born;
  if (u.stays) return { step: 0, thawing: false };
  if (age >= FROST.lasts) return { step: DRAW.frostAging, thawing: true };
  return { step: Math.max(0, Math.min(DRAW.frostAging, Math.ceil(age - (FROST.lasts - DRAW.frostAging)))), thawing: false };
}

function body(u, time) {
  const f = u.f;
  const { step, thawing } = ageOf(u, time);
  const key = `${f.stamp}:${step}:${thawing ? u.gone : -1}`;
  const had = DRAWN.get(f);
  if (had && had.key === key) return had.rects;
  const pw = f.w * CELL;
  const ph = f.h * CELL;
  const x0 = f.x * CELL;
  const y0 = f.y * CELL;
  const ice = (i, j) => i >= 0 && j >= 0 && i < f.w && j < f.h && f.cells[j * f.w + i] !== 0;
  const tone = new Uint8Array(pw * ph);
  for (let py = 0; py < ph; py++) {
    for (let px = 0; px < pw; px++) {
      const i = px >> 1;
      const j = py >> 1;
      if (!ice(i, j)) continue;
      const k = j * f.w + i;
      const lx = x0 + px;
      const ly = y0 + py;
      const h = hash(lx, ly);
      let t;
      if (!ice(i, j - 1) && !(py & 1)) t = 1;
      else if (!ice(i, j + 1) && py & 1) t = 5;
      else if (!ice(i - 1, j) && !(px & 1)) t = 1;
      else if (!ice(i + 1, j) && px & 1) t = 10;
      else if (thawing && u.depth[k] === u.gone + 1) t = 9;
      else if (thawing) t = h % 13 === 0 ? 6 : 8;
      else if (!ice(i, j - 1)) t = 2;
      // A crack runs down some columns of the frost, more of them the nearer it is to its thaw,
      // with a jog every few rows; and the rime in the body thins as they come.
      else if (step && hash(lx >> 2, 5) % DRAW.frostAging < step && (lx & 3) === ((ly >> 2) & 1) + 1 && hash(lx >> 2, ly >> 3) % 3) t = 7;
      else if (h % (9 + step * 4) === 0) t = 6;
      else t = u.depth[k] > 2 ? 4 : 3;
      tone[py * pw + px] = t;
    }
  }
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
        now.set(at, r ?? [x0 + px, y0 + py, e - px, 1, TONE[t]]);
      }
      px = e;
    }
    for (const r of open.values()) rects.push(r);
    open = now;
  }
  DRAWN.set(f, { key, rects });
  return rects;
}

// Where the flame is on it: each cell that holds heat, in runs along its row, by how hot it is.
function heat(ctx, f) {
  const x0 = f.x * CELL;
  const y0 = f.y * CELL;
  const level = (k) => (!f.cells[k] ? 0 : f.heat[k] >= 0.75 ? 3 : f.heat[k] >= 0.45 ? 2 : f.heat[k] >= 0.15 ? 1 : 0);
  for (let j = 0; j < f.h; j++) {
    for (let i = 0; i < f.w; ) {
      const l = level(j * f.w + i);
      let e = i + 1;
      while (e < f.w && level(j * f.w + e) === l) e++;
      if (l) {
        ctx.fillStyle = l === 3 ? HOT : l === 2 ? WARM : SHEEN;
        ctx.fillRect(x0 + i * CELL, y0 + j * CELL, (e - i) * CELL, CELL);
      }
      i = e;
    }
  }
}

// The ring of a pulse running out to its edge, in single pixels round it, white at its leading
// edge and fading as it goes; and once it is out, a second, fainter ring held at the edge.
function ring(ctx, r, time) {
  const k = (time - r.at) / DRAW.frostRing;
  if (!(k >= 0 && k < 1)) return;
  const R = FROST.across / 2;
  const out = 2 + (R - 2) * (1 - (1 - k) ** 3);
  const fade = Math.round((1 - k) * 10) / 10;
  if (!fade) return;
  const dots = (radius, colour, gap) => {
    ctx.fillStyle = colour;
    const n = Math.max(8, Math.round((Math.PI * 2 * radius) / gap));
    let lx = NaN;
    let ly = NaN;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const x = Math.round(r.x + Math.cos(a) * radius);
      const y = Math.round(r.y + Math.sin(a) * radius);
      if (x === lx && y === ly) continue;
      ctx.fillRect(x, y, 1, 1);
      lx = x;
      ly = y;
    }
  };
  dots(out, see(C.white, fade), 1.5);
  if (out > 5) dots(out - 3, see(C.cyan, Math.round(fade * 5) / 10), 3);
}

// The charges on the readouts: the coil's flake, and a mark for each charge beside it, three
// pixels wide and six tall, bright when it is there and filling from the foot as it comes back,
// big enough that a charge half back is seen to have risen; all three red for a moment when a press
// came to nothing.
const KEY = { W: C.white, C: C.cyan, K: C.sky, B: C.blue, M: C.slate, R: C.red };
const FLAKE = ['...W...', '.K.C.K.', '..CWC..', 'WCWWWCW', '..CWC..', '.K.C.K.', '...W...'];
function marks(p, game) {
  const rows = FLAKE.map((r) => r + '.');
  const denied = p.denied !== null && game.time - p.denied < 0.5;
  for (let c = 0; c < FROST.charges; c++) {
    // The charges spent come back in the order they were spent, so the last marks are the empty ones.
    const spent = c - (FROST.charges - p.spent.length);
    const fill = spent < 0 ? 6 : Math.floor(Math.min(1, (game.time - p.spent[spent]) / FROST.back) * 6);
    for (let r = 0; r < 7; r++) {
      let m = '...';
      if (r >= 1) {
        const lit = 6 - (r - 1) <= fill;
        m = denied ? 'RRR' : spent < 0 ? (r === 1 ? 'WWW' : 'CCC') : lit ? 'BBB' : 'MMM';
      }
      rows[r] += (c ? '.' : '') + m;
    }
  }
  return rows;
}

// For tools/shapes.mjs: the frost the rule's proof stands, thrown `age` seconds ago; and the coil
// held with charges spent so many seconds ago, and a press just now that found none.
function aged(p, game, age) {
  rule.work(p);
  for (const u of p.pulses) Object.assign(u, { stays: false, born: game.time - age });
}
function charged(p, game, ago, denied = false) {
  game.kit.add('frost');
  p.spent = ago.map((s) => game.time - s);
  p.denied = denied ? game.time : null;
}

export default {
  knobs: { lights: LIGHTS, picture: DRAW },
  // In front of the liquid and the tiles, over the water frozen in it, as the ice is.
  depth: 20,
  // The states a player must tell apart, for tools/shapes.mjs: frost fresh and frost about to
  // thaw; and on the readouts, how many charges the coil has, one coming back, and a press that
  // came to nothing.
  pairs: [
    { name: 'frost standing and about to thaw', a: (p, g) => aged(p, g, 0), b: (p, g) => aged(p, g, FROST.lasts - 0.25) },
    { name: 'three charges and two', a: (p, g) => charged(p, g, []), b: (p, g) => charged(p, g, [0]) },
    { name: 'a charge spent and one coming back', a: (p, g) => charged(p, g, [0]), b: (p, g) => charged(p, g, [FROST.back / 2]) },
    { name: 'no charge and a press for none', a: (p, g) => charged(p, g, [0, 0, 0]), b: (p, g) => charged(p, g, [0, 0, 0], true) },
  ],
  front(ctx, p, game, view) {
    // The cold is light and haze, not stuff, and has no ink round it.
    if (view.inking) return;
    for (const u of p.pulses ?? []) {
      const f = u.f;
      if (!f.left || !seen(view, f.x * CELL, f.y * CELL, f.w * CELL, f.h * CELL)) continue;
      for (const [x, y, w, h, c] of body(u, game.time)) {
        ctx.fillStyle = c;
        ctx.fillRect(x, y, w, h);
      }
      if (f.hot || f.heat.some((h) => h >= 0.15)) heat(ctx, f);
    }
    if (p.ring && seen(view, p.ring.x - 16, p.ring.y - 16, 32, 32)) ring(ctx, p.ring, game.time);
  },
  // The cold glow of each pulse's frost, the flash of a pulse being thrown, and the warmth where
  // the flame is melting it.
  lights(p, game, put) {
    for (const u of p.pulses ?? []) {
      const f = u.f;
      if (!f.left) continue;
      put(u.x, u.y, LIGHTS.frostIce, f.left / f.total);
      if (f.hot) put(f.hx, f.hy, LIGHTS.frostMelt, Math.min(1, f.hot / LIGHTS.frostMelt.cells));
    }
    const k = p.ring ? (game.time - p.ring.at) / DRAW.frostRing : 1;
    if (k >= 0 && k < 1) put(p.ring.x, p.ring.y, LIGHTS.frostPulse, 1 - k);
  },
  // The charges, while the player holds the coil.
  readout(p, game) {
    if (!game.kit?.has('frost') || !p.spent) return null;
    return { icon: marks(p, game), key: KEY, text: '', lit: false };
  },
};
