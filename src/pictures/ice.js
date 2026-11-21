// What is seen of ice: a pale block with a dark line round it, a hard white along its top and its
// left and shadowed along its right and its foot, a pale rime where it is dry and a deep blue
// where water is frozen in it, with a glint cut here and there across it and bubbles caught in
// the wet; and where the flame is on it, a sheen of water, a warm glow, and cracks. All of it is drawn from the field's own cells, so
// a hole melted in it is a hole in the picture. Its rule is in `src/parts/ice.js`.
import { CELL } from '../level.js';
import { C, LIQUID } from '../palette.js';
import { hash, seen, runs, outline } from './common.js';
import rule from '../parts/ice.js';

// Its lights, kept here and lent to `LIGHTS` in src/lights.js, where the tuning panel finds them:
// a cool glow in the ice, so that a block in the dark is seen to be clear, and a warm one where the
// flame is melting it, as strong as the melting is wide.
const LIGHTS = {
  ice: { radius: 30, strength: 0.3, shadow: 0, rgb: [0.55, 0.85, 1] },
  iceMelt: { radius: 28, strength: 0.6, shadow: 0, rgb: [1, 0.7, 0.4], cells: 40 },
};

// A palette colour with some of what is behind it let through, as glass is drawn, so the ice is
// seen into: the wall behind it, and its own depth.
const see = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
// What each pixel of the ice is, by how far it is under the ice's open top, and its edges:
//   1, 2   the top face: its hard white lip, and the band under it
//   3      the first cell under the face, and the frozen ripples in wet ice
//   4, 5   the body, and deeper down
//   6, 7   the left side, its lit rim and the light just inside it
//   8, 9   the right side, its rim in shade and the shade just inside it
//   10     the foot
//   11     the fractures that split it into blocks
//   12     the cool shade over the foot
// It has the dark line round it that every solid thing in front of the water has (`outline` in
// common.js), and its face is whiter and fuller than any water, a hard white along its top and a
// cool shade at its foot, so that it reads as a block cut from something solid and not as a pool,
// in the sun beside bright water as in the cave. Dry ice is a pale rime, a little of the wall
// behind seen through it. Wet ice is not: the liquid draws no particle held in ice (`POINTS` in
// src/liquid.js), and it is kept a deep, full blue under the same white face, darker than the
// water at its top, with pale frozen ripples running through it, because that is how a player
// tells ice with water in it, which runs when it is melted, from ice with none, which does not.
const DRY = [null, C.white, see(C.rime, 0.95), see(C.rime, 0.9), see(C.rime, 0.82), see(C.rimeShade, 0.85), C.white, see(C.rime, 0.95), C.rimeShade, see(C.rimeShade, 0.85), C.steel, see(C.rimeShade, 0.95), see(C.rimeShade, 0.9)];
const WET = [null, C.white, C.rime, C.cyan, C.blue, C.blue, C.white, C.cyan, C.navy, C.blue, C.navy, C.sky, C.navy];
// Ice with yellow or green frozen in it is that colour (what is frozen is what melts, and the dyes are told by it before they are let go),
// under the same white face, in the tones of the liquid itself (`LIQUID` in src/palette.js) and a darker one for its shade.
const tinted = (l, dark) => [null, C.white, C.rime, l.band, l.deep, l.deep, C.white, l.band, dark, l.deep, dark, l.body, dark];
const WETS = { water: WET, yellow: tinted(LIQUID.yellow, C.rust), green: tinted(LIQUID.green, LIQUID.green.deep) };
const CUTS = { water: C.navy, yellow: C.rustDark, green: LIQUID.green.deep };
// What is laid over the body: a glint cut across it, white with a shade under it so it reads as a
// cut in a hard face, a bubble, and, where the flame is on it, a sheen of water that grows as it
// warms, and cracks. The warmth itself is the light (`iceMelt`), which the post pass lays over the
// ice: a warm colour drawn on the ice's blues would only muddy them.
const GLINT = C.white;
const CUT = { dry: C.rimeShade, wet: C.navy };
const BUBBLE = see(C.white, 0.7);
const SHEEN = see(C.white, 0.2);
const WARM = see(C.white, 0.35);
const HOT = see(C.white, 0.5);
const CRACK = see(C.navy, 0.85);

// Worked out again only when the field's cells change: the body as rectangles, each run of one
// tone in a row of pixels merged with the same run in the rows under it, the glints and bubbles
// over it, and the dark line round it. Kept for each field, by its stamp.
const DRAWN = new WeakMap();

// Whether a pixel of the level lies on a fracture: in some of the columns of sixteen pixels a
// line runs down, a pixel to one side and back every four rows, broken off here and there.
function crack(x, y) {
  const band = Math.floor(x / 16);
  const h = hash(band, 7);
  if (h % 3 === 0 || hash(band, Math.floor(y / 12)) % 4 === 0) return false;
  return x === band * 16 + 4 + (h % 8) + ((y >> 2) & 1);
}
function body(f, wet, liquid = 'water') {
  const had = DRAWN.get(f);
  if (had && had.stamp === f.stamp) return had;
  const pw = f.w * CELL;
  const ph = f.h * CELL;
  const x0 = f.x * CELL;
  const y0 = f.y * CELL;
  const ice = (i, j) => i >= 0 && j >= 0 && i < f.w && j < f.h && f.cells[j * f.w + i] !== 0;
  // How many cells of ice there are over each, down to it, in its column.
  const depth = new Uint16Array(f.w * f.h);
  for (let i = 0; i < f.w; i++) for (let j = 0; j < f.h; j++) if (ice(i, j)) depth[j * f.w + i] = ice(i, j - 1) ? depth[(j - 1) * f.w + i] + 1 : 0;
  const tone = new Uint8Array(pw * ph);
  for (let py = 0; py < ph; py++) {
    for (let px = 0; px < pw; px++) {
      const i = px >> 1;
      const j = py >> 1;
      if (!ice(i, j)) continue;
      const d = depth[j * f.w + i];
      const top = py & 1;
      let t;
      const lx = x0 + px;
      const ly = y0 + py;
      if (!ice(i, j + 1) && top) t = 10;
      else if (!ice(i - 1, j)) t = px & 1 ? 7 : 6;
      else if (!ice(i + 1, j)) t = px & 1 ? 8 : 9;
      else if (!ice(i, j + 1)) t = 12;
      else if (d === 0) t = top ? 2 : 1;
      else if (d === 1) t = 3;
      else if (crack(lx, ly)) t = 11;
      else if (wet && ly % 8 === 4 && hash(Math.floor(lx / 6), ly) % 3 === 0) t = 3;
      else t = d < 8 ? 4 : 5;
      tone[py * pw + px] = t;
    }
  }
  const rects = runs(tone, pw, ph, x0, y0, wet ? (WETS[liquid] ?? WET) : DRY);
  // A glint, a short stroke slanting up to the right, in some of the squares of sixteen pixels,
  // where the stroke is all in the body; and in wet ice a bubble in some others. Placed by the
  // level's pixels, so that ice melting around one does not move it.
  const over = [];
  const inBody = (px, py) => {
    const t = px >= 0 && py >= 0 && px < pw && py < ph ? tone[py * pw + px] : 0;
    return t >= 3 && t <= 5;
  };
  for (let sy = Math.floor(y0 / 16) * 16; sy < y0 + ph; sy += 16) {
    for (let sx = Math.floor(x0 / 16) * 16; sx < x0 + pw; sx += 16) {
      const h = hash(sx, sy);
      const gx = sx + 3 + (h % 8) - x0;
      const gy = sy + 4 + ((h >> 3) % 8) - y0;
      if (h % 3 !== 2 && [0, 1, 2, 3].every((k) => inBody(gx + k, gy - k))) {
        const cut = wet ? (CUTS[liquid] ?? CUT.wet) : CUT.dry;
        over.push([x0 + gx, y0 + gy + 1, 2, 1, cut], [x0 + gx + 2, y0 + gy, 1, 1, cut], [x0 + gx + 3, y0 + gy - 1, 1, 1, cut]);
        over.push([x0 + gx, y0 + gy, 2, 1, GLINT], [x0 + gx + 2, y0 + gy - 1, 1, 1, GLINT], [x0 + gx + 3, y0 + gy - 2, 1, 1, GLINT]);
      } else if (wet && h % 3 === 2 && inBody(gx, gy) && inBody(gx + 1, gy + 1)) {
        over.push([x0 + gx, y0 + gy, 1, 1, BUBBLE]);
        if (h % 2) over.push([x0 + gx + 3, y0 + gy + 5, 1, 1, BUBBLE]);
      }
    }
  }
  const out = { stamp: f.stamp, rects, over, ink: outline(f) };
  DRAWN.set(f, out);
  return out;
}

const draw = (ctx, list) => {
  for (const [x, y, w, h, c] of list) {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  }
};

// Where the flame is on it: each cell that holds heat, in runs along its row of cells, by how hot
// it is; a crack in some of the hottest; and a bright lip of water along the top of the melting.
function heat(ctx, f) {
  const x0 = f.x * CELL;
  const y0 = f.y * CELL;
  const level = (k) => (!f.cells[k] ? 0 : f.heat[k] >= 0.75 ? 3 : f.heat[k] >= 0.45 ? 2 : f.heat[k] >= 0.15 ? 1 : 0);
  for (let j = 0; j < f.h; j++) {
    for (let i = 0; i < f.w; ) {
      const k = j * f.w + i;
      const l = level(k);
      let e = i + 1;
      while (e < f.w && level(j * f.w + e) === l) e++;
      if (l) {
        ctx.fillStyle = l === 3 ? HOT : l === 2 ? WARM : SHEEN;
        ctx.fillRect(x0 + i * CELL, y0 + j * CELL, (e - i) * CELL, CELL);
        if (l >= 2) {
          ctx.fillStyle = CRACK;
          for (let c = i; c < e; c++) {
            const h = hash(f.x + c, f.y + j);
            if (h % 5 === 0) ctx.fillRect(x0 + c * CELL + (h & 1), y0 + j * CELL, 1, CELL);
            else if (h % 5 === 1 && l === 3) ctx.fillRect(x0 + c * CELL, y0 + j * CELL + 1, CELL, 1);
          }
        }
        // Over an open cell, the melting face is wet, and catches the light.
        if (j === 0 || !f.cells[k - f.w]) {
          ctx.fillStyle = BUBBLE;
          ctx.fillRect(x0 + i * CELL, y0 + j * CELL, (e - i) * CELL, 1);
        }
      }
      i = e;
    }
  }
}

export default {
  knobs: { lights: LIGHTS },
  // In front of the liquid and the tiles, over the water frozen in it, which the liquid does not
  // draw while it is held; and under the player and the gems, which may be seen through it.
  depth: 20,
  // The states a player must tell apart, for tools/shapes.mjs: ice with no water in it and ice
  // with water frozen in it, which runs when it is melted; and ice, and the water it melts to.
  pairs: [
    { name: 'dry and with water frozen in it', a: (p) => void (p.wet = false), b: (p) => void (p.wet = true) },
    {
      name: 'ice and the water it melts to',
      a: (p) => void (p.wet = true),
      b: (p) => {
        p.wet = true;
        const { x, y, w, h } = p.f;
        rule.work(p);
        return { water: [{ x: x * CELL, y: y * CELL, w: w * CELL, h: h * CELL }] };
      },
    },
  ],
  front(ctx, p, game, view) {
    // Its dark line is its own (`outline`), drawn under it, and not the ink pass's.
    if (view.inking) return;
    const f = p.f;
    if (!f.left || !seen(view, f.x * CELL - 1, f.y * CELL - 1, f.w * CELL + 2, f.h * CELL + 2)) return;
    const b = body(f, !!p.wet, p.liquid);
    draw(ctx, b.ink);
    draw(ctx, b.rects);
    draw(ctx, b.over);
    // Heat is drawn until it has drained, which goes on after the flame has gone: so it is looked
    // for, which is a pass over a few thousand numbers at most.
    if (f.hot || f.heat.some((h) => h >= 0.15)) heat(ctx, f);
  },
  // The cool glow at the middle of its top, while any of it is left; and the warm one where it
  // is melting.
  lights(p, game, put) {
    const f = p.f;
    if (!f.left) return;
    put((f.x + f.w / 2) * CELL, (f.y + Math.min(f.h, 8) / 2) * CELL, LIGHTS.ice);
    if (f.hot) put(f.hx, f.hy, LIGHTS.iceMelt, Math.min(1, f.hot / LIGHTS.iceMelt.cells));
  },
};
