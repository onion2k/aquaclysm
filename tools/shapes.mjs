// Holds that every state a player must read is told by more than its colour: by a shape, a
// position or a pattern, which a player who cannot tell red from green reads as well as anyone.
// In Node, with no page and no GPU. Each kind's picture says the pairs of its states that must be
// told apart (`pairs`, at the top of src/pictures/index.js), and the readouts say theirs (`PAIRS`
// in src/hud.js); this file is told of no kind. Each state is drawn as the game draws it, by
// src/draw.js and src/hud.js, into a buffer of pixels: the part in the room its kind's sample
// makes (tools/kinds/samples.js), with the camera on it and the player out of the way, and the
// readouts over it. The two pictures are then turned to lightness alone (CIE L*) and must differ
// by at least STEP over at least COUNT pixels; and again after each of the three common kinds of
// colour blindness is laid over their colours (protan, deutan, tritan: Machado, Oliveira and
// Fernandes, 2009, at full strength, in linear light), since a red and a green of one lightness
// to one eye are not so to another.
//
// What is not drawn: the light and the post pass, which lay a glow over the picture and change no
// pixel's place, and the liquid, which a state told by the water itself (a pit flooding) stands
// in for with still water laid in the boxes the state gives, in the liquid's own colours by its
// own rule (src/liquid.js, `look`).
//
//   node tools/shapes.mjs              every pair, pass or fail, then the kinds that say no states
//   node tools/shapes.mjs --out dir    and a picture of each pair: both states side by side at
//                                      game size, then four times as big, in colour and in L*
import './steady.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join } from 'node:path';

// How far apart two pixels must be in lightness to count, in L* (0 black to 100 white). Ten is
// half of one step of the palette's own ramp of greys (slate 25, steel 45, silver 70, white 96):
// a tone the eye tells at a glance, where the palette's darkest blues, which it leans on for
// depth and not for meaning (night 11, brick 14, deep 16), are closer than that to each other.
const STEP = 10;
// How many pixels must so differ. Nine is a mark three pixels square, the smallest thing the game
// draws to be read as a thing in its own right (a lever's ball, a lantern's flame, a gem's mark
// on the title), seen at two or three screen pixels to one of the game's.
const COUNT = 9;

const out = (() => {
  const i = process.argv.indexOf('--out');
  return i < 0 ? null : process.argv[i + 1];
})();

// --- A canvas that draws into pixels -------------------------------------------------------
// Only what tools/drawn.mjs lets the drawing ask for: rectangles in a palette colour, with or
// without some of what is behind let through, copies of other such canvases, and whole-pixel
// translation. Colours are mixed over what is there as a browser's canvas mixes them.
const parse = (s) => {
  if (s[0] === '#') return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16), 1];
  const m = /^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/.exec(s);
  if (!m) throw new Error(`a colour this canvas does not know: ${s}`);
  return [+m[1], +m[2], +m[3], +m[4]];
};
const colours = new Map();
const colourOf = (s) => colours.get(s) ?? colours.set(s, parse(s)).get(s);

function pixelCanvas(width = 300, height = 150) {
  let w = width;
  let h = height;
  let px = new Float32Array(w * h * 4);
  const state = { tx: 0, ty: 0, fill: '#000000', stack: [] };
  const canvas = {
    get width() {
      return w;
    },
    set width(v) {
      w = v;
      px = new Float32Array(w * h * 4);
    },
    get height() {
      return h;
    },
    set height(v) {
      h = v;
      px = new Float32Array(w * h * 4);
    },
    get pixels() {
      return px;
    },
    getContext: () => ctx,
  };
  // Source over, with the colour not premultiplied, as a canvas keeps it.
  const put = (i, r, g, b, a) => {
    const da = px[i + 3];
    const oa = a + da * (1 - a);
    if (oa <= 0) return;
    px[i] = (r * a + px[i] * da * (1 - a)) / oa;
    px[i + 1] = (g * a + px[i + 1] * da * (1 - a)) / oa;
    px[i + 2] = (b * a + px[i + 2] * da * (1 - a)) / oa;
    px[i + 3] = oa;
  };
  const ctx = {
    canvas,
    get fillStyle() {
      return state.fill;
    },
    set fillStyle(v) {
      state.fill = String(v);
    },
    fillRect(x, y, rw, rh) {
      const [r, g, b, a] = colourOf(state.fill);
      const x0 = Math.max(0, x + state.tx);
      const y0 = Math.max(0, y + state.ty);
      const x1 = Math.min(w, x + state.tx + rw);
      const y1 = Math.min(h, y + state.ty + rh);
      for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) put((yy * w + xx) * 4, r, g, b, a);
    },
    clearRect(x, y, rw, rh) {
      const x0 = Math.max(0, x + state.tx);
      const y0 = Math.max(0, y + state.ty);
      const x1 = Math.min(w, x + state.tx + rw);
      const y1 = Math.min(h, y + state.ty + rh);
      for (let yy = y0; yy < y1; yy++) px.fill(0, (yy * w + x0) * 4, (yy * w + x1) * 4);
    },
    drawImage(src, ...a) {
      const [sx, sy, sw, sh, dx, dy] = a.length === 8 ? a : [0, 0, src.width, src.height, a[0], a[1]];
      const from = src.pixels;
      const ox = dx + state.tx - sx;
      const oy = dy + state.ty - sy;
      const x0 = Math.max(sx, -ox);
      const y0 = Math.max(sy, -oy);
      const x1 = Math.min(sx + sw, w - ox);
      const y1 = Math.min(sy + sh, h - oy);
      for (let yy = y0; yy < y1; yy++)
        for (let xx = x0; xx < x1; xx++) {
          const s = (yy * src.width + xx) * 4;
          if (from[s + 3] > 0) put(((yy + oy) * w + xx + ox) * 4, from[s], from[s + 1], from[s + 2], from[s + 3]);
        }
    },
    save() {
      state.stack.push([state.tx, state.ty, state.fill]);
    },
    restore() {
      const s = state.stack.pop();
      if (s) [state.tx, state.ty, state.fill] = s;
    },
    translate(x, y) {
      state.tx += x;
      state.ty += y;
    },
  };
  return canvas;
}
globalThis.document = { createElement: (tag) => (tag === 'canvas' ? pixelCanvas() : {}) };

// The game's modules are read only now, so that every canvas they make is one of these.
const { createArt, drawBack, drawFront } = await import('../src/draw.js');
const { drawHud, PAIRS: HUD_PAIRS } = await import('../src/hud.js');
const PICTURES = await import('../src/pictures/index.js');
const { createGame } = await import('../src/game.js');
const { buildLevel, TILE, PX_W, PX_H } = await import('../src/level.js');
const { twoOfEverything } = await import('./kinds/samples.js');
const { C, LIQUID } = await import('../src/palette.js');

// --- Colour and lightness ------------------------------------------------------------------
const lin = (v) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const LIN = Float32Array.from({ length: 256 }, (_, i) => lin(i));
const lstar = (y) => (y > 216 / 24389 ? 116 * Math.cbrt(y) - 16 : (24389 / 27) * y);
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const VIEWS = {
  L: null,
  protan: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deutan: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritan: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
};
// The lightness of a colour of 0 to 255 a channel, as seen in a view.
function lightness(r, g, b, m) {
  let R = LIN[Math.round(r)];
  let G = LIN[Math.round(g)];
  let B = LIN[Math.round(b)];
  if (m) [R, G, B] = [clamp01(m[0] * R + m[1] * G + m[2] * B), clamp01(m[3] * R + m[4] * G + m[5] * B), clamp01(m[6] * R + m[7] * G + m[8] * B)];
  return lstar(0.2126 * R + 0.7152 * G + 0.0722 * B);
}

// --- Drawing a state -----------------------------------------------------------------------
const VIEW_W = 480;
const VIEW_H = 270;
const TIME = 3.3;
// Still water in boxes of level pixels, as the liquid draws water at rest: a white line where it
// meets the air, a pale band under it, the body, and deep water under nine and eighteen pixels of
// it. Drawn between the back and the front, where the liquid is.
function stillWater(ctx, boxes, cam) {
  const LOOK = [[1, C.white], [3, C.cyan], [18, C.sky], [Infinity, C.blue]];
  for (const b of boxes)
    for (let y = 0; y < b.h; y++) {
      ctx.fillStyle = LOOK.find(([d]) => y < d)[1];
      ctx.fillRect(b.x - cam.x, b.y + y - cam.y, b.w, 1);
    }
}

// The whole frame, back, water, front and readouts, flattened over the darkest of the palette,
// as an RGB buffer of the view. `crop` is a box on the view to keep, and the readouts' layer is
// kept whole beside it.
const NIGHT = parse(C.pitch);
function flatten(layers, box) {
  const rgb = new Float32Array(box.w * box.h * 3);
  for (let y = 0; y < box.h; y++)
    for (let x = 0; x < box.w; x++) {
      let [r, g, b] = NIGHT;
      for (const c of layers) {
        const i = ((box.y + y) * c.width + box.x + x) * 4;
        const a = c.pixels[i + 3];
        r = c.pixels[i] * a + r * (1 - a);
        g = c.pixels[i + 1] * a + g * (1 - a);
        b = c.pixels[i + 2] * a + b * (1 - a);
      }
      const o = (y * box.w + x) * 3;
      rgb[o] = r;
      rgb[o + 1] = g;
      rgb[o + 2] = b;
    }
  return { w: box.w, h: box.h, rgb };
}

const PLAYING = { state: 'playing' };
// A part's state: a fresh game of its level, the part put in the state, drawn with the camera on
// its room. Gives back the room as it is seen and the readouts.
function drawPart(level, room, state) {
  const g = createGame(level);
  g.time = TIME;
  Object.assign(g.player, { x: -1000, y: -1000, vx: 0, vy: 0 });
  const part = g.byId[room.id];
  const said = state(part, g) ?? {};
  const art = createArt(level);
  const clampTo = (v, hi) => Math.max(0, Math.min(hi, v));
  const cam = { x: clampTo(Math.round((room.x0 + room.x1) / 2 - VIEW_W / 2), PX_W - VIEW_W), y: clampTo(Math.round((room.y0 + room.y1) / 2 - VIEW_H / 2), PX_H - VIEW_H) };
  const back = pixelCanvas(VIEW_W, VIEW_H);
  const water = pixelCanvas(VIEW_W, VIEW_H);
  const front = pixelCanvas(VIEW_W, VIEW_H);
  const hud = pixelCanvas(VIEW_W, VIEW_H);
  drawBack(back.getContext('2d'), art, g, cam);
  stillWater(water.getContext('2d'), Array.isArray(said.water) ? said.water : [], cam);
  drawFront(front.getContext('2d'), art, g, cam);
  drawHud(hud.getContext('2d'), g, PLAYING);
  const box = { x: room.x0 - TILE - cam.x, y: room.y0 - TILE - cam.y, w: room.x1 - room.x0 + TILE * 2, h: room.y1 - room.y0 + TILE * 2 };
  return [flatten([back, water, front], box), flatten([hud], { x: 0, y: 0, w: VIEW_W, h: 32 })];
}

// A readouts' state: a fresh game of level one, and the screen the state gives, alone.
const one = buildLevel();
function drawScreen(state) {
  const g = createGame(one);
  g.time = TIME;
  const ui = state(g);
  const hud = pixelCanvas(VIEW_W, VIEW_H);
  drawHud(hud.getContext('2d'), g, ui);
  return [flatten([hud], { x: 0, y: 0, w: VIEW_W, h: VIEW_H })];
}

// How many pixels differ by STEP or more, in each view, over every picture of the two states.
function differ(a, b) {
  const n = {};
  for (const [name, m] of Object.entries(VIEWS)) {
    let count = 0;
    a.forEach((pa, k) => {
      const pb = b[k];
      for (let i = 0; i < pa.rgb.length; i += 3) {
        if (pa.rgb[i] === pb.rgb[i] && pa.rgb[i + 1] === pb.rgb[i + 1] && pa.rgb[i + 2] === pb.rgb[i + 2]) continue;
        if (Math.abs(lightness(pa.rgb[i], pa.rgb[i + 1], pa.rgb[i + 2], m) - lightness(pb.rgb[i], pb.rgb[i + 1], pb.rgb[i + 2], m)) >= STEP) count++;
      }
    });
    n[name] = count;
  }
  return n;
}

// --- A picture of a pair, for looking at -----------------------------------------------------
const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function png(w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w * 3; x++) raw[y * (w * 3 + 1) + 1 + x] = rgb[y * w * 3 + x];
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
// Both states side by side, at game size;
// under them the same four times as big; and under that, four times as big in L* alone.
// A whole screen is cut down to where the two differ, and a little round it.
function cut(p, box) {
  const rgb = new Float32Array(box.w * box.h * 3);
  for (let y = 0; y < box.h; y++) rgb.set(p.rgb.subarray(((box.y + y) * p.w + box.x) * 3, ((box.y + y) * p.w + box.x + box.w) * 3), y * box.w * 3);
  return { w: box.w, h: box.h, rgb };
}
function picture(file, a, b) {
  // The picture of the two where they differ: the room, or the readouts over it.
  const k = Math.max(0, a.findIndex((p, i) => p.rgb.some((v, j) => v !== b[i].rgb[j])));
  let pa = a[k];
  let pb = b[k];
  if (pa.w > 200) {
    let [x0, y0, x1, y1] = [pa.w, pa.h, 0, 0];
    for (let i = 0; i < pa.rgb.length; i += 3)
      if (pa.rgb[i] !== pb.rgb[i] || pa.rgb[i + 1] !== pb.rgb[i + 1] || pa.rgb[i + 2] !== pb.rgb[i + 2]) {
        const x = (i / 3) % pa.w;
        const y = Math.floor(i / 3 / pa.w);
        [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x + 1), Math.max(y1, y + 1)];
      }
    if (x1 > x0) {
      const box = { x: Math.max(0, x0 - 12), y: Math.max(0, y0 - 12) };
      Object.assign(box, { w: Math.min(pa.w, x1 + 12) - box.x, h: Math.min(pa.h, y1 + 12) - box.y });
      [pa, pb] = [cut(pa, box), cut(pb, box)];
    }
  }
  const gap = 4;
  const S = 4;
  const w1 = pa.w * 2 + gap;
  const W = Math.max(w1, (pa.w * 2 + gap) * S);
  const H = pa.h + gap + pa.h * S * 2 + gap;
  const rgb = new Uint8Array(W * H * 3).fill(40);
  const set = (x, y, c) => rgb.set(c, (y * W + x) * 3);
  const at = (p, x, y) => [p.rgb[(y * p.w + x) * 3], p.rgb[(y * p.w + x) * 3 + 1], p.rgb[(y * p.w + x) * 3 + 2]];
  const grey = (c) => {
    const v = Math.round((lightness(...c, null) / 100) * 255);
    return [v, v, v];
  };
  [pa, pb].forEach((p, k) => {
    for (let y = 0; y < p.h; y++)
      for (let x = 0; x < p.w; x++) {
        const c = at(p, x, y);
        set(k * (p.w + gap) + x, y, c);
        for (let dy = 0; dy < S; dy++)
          for (let dx = 0; dx < S; dx++) {
            set(k * (p.w + gap) * S + x * S + dx, p.h + gap + y * S + dy, c);
            set(k * (p.w + gap) * S + x * S + dx, p.h + gap + p.h * S + gap + y * S + dy, grey(c));
          }
      }
  });
  writeFileSync(file, png(W, H, rgb));
}

// --- Every pair ------------------------------------------------------------------------------
const levels = twoOfEverything();
const roomOf = (kind) => {
  for (const level of levels) {
    const room = level.rooms.find((r) => r.kind === kind && r.half === 0);
    if (room) return { level, room: { ...room, id: room.id } };
  }
  return null;
};
const rows = [];
const silent = [];
const wrong = [];
for (const [kind, pic] of Object.entries(PICTURES)) {
  if (!pic.pairs?.length) {
    silent.push(kind);
    continue;
  }
  const where = roomOf(kind);
  if (!where) {
    wrong.push(`${kind} says pairs but has no sample to draw them in`);
    continue;
  }
  for (const p of pic.pairs) rows.push({ who: kind, name: p.name, draw: (s) => drawPart(where.level, where.room, s), a: p.a, b: p.b });
}
for (const p of HUD_PAIRS ?? []) rows.push({ who: 'readouts', name: p.name, draw: drawScreen, a: p.a, b: p.b });

if (out) mkdirSync(out, { recursive: true });
let failed = 0;
const pad = (s, n) => String(s).padEnd(n);
console.log(`two states differ by ${STEP} or more in L* over ${COUNT} pixels or more, in each view\n`);
console.log(`${pad('', 6)}${pad('what', 11)}${pad('pair', 44)}${['L', 'protan', 'deutan', 'tritan'].map((v) => pad(v, 8)).join('')}`);
for (const r of rows) {
  let n;
  let pa;
  let pb;
  try {
    pa = r.draw(r.a);
    pb = r.draw(r.b);
    n = differ(pa, pb);
  } catch (err) {
    failed++;
    console.log(`FAIL  ${pad(r.who, 11)}${pad(r.name, 44)}threw: ${err.stack.split('\n').slice(0, 2).join(' | ')}`);
    continue;
  }
  const ok = Object.values(n).every((c) => c >= COUNT);
  if (!ok) failed++;
  console.log(`${ok ? 'ok    ' : 'FAIL  '}${pad(r.who, 11)}${pad(r.name, 44)}${Object.values(n).map((c) => pad(c, 8)).join('')}`);
  if (out) picture(join(out, `${r.who}-${r.name.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '')}.png`), pa, pb);
}
for (const w of wrong) {
  failed++;
  console.log(`FAIL  ${w}`);
}

// --- The liquids -----------------------------------------------------------------------------
// The three liquids are told by their tones (`LIQUID` in src/palette.js), and a player who cannot tell
// two colours apart must tell them by lightness: so the same tone of any two liquids, body against body
// and deep against deep, differs by STEP or more in L*, seen plainly and through each of the three
// kinds of colour-blindness. Those are the tones that fill the liquid and say what it is. The pale
// bands (the edge under the surface line, the spray) are printed and held to nothing: each is lighter
// than any body, they lie nearer one another (yellow's and water's are 7 apart, water's and green's 3),
// and what they edge is told by the body under them.
const HELD = ['body', 'deep'];
const hexOf = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
const names = Object.keys(LIQUID);
console.log(`\nthe liquids' tones, the gap in L* between the same tone of two liquids (${STEP} or more is held for ${HELD.join(' and ')}):`);
console.log(`${pad('', 6)}${pad('tone', 24)}${['L', 'protan', 'deutan', 'tritan'].map((v) => pad(v, 8)).join('')}`);
for (const tone of Object.keys(LIQUID.water))
  for (let i = 0; i < names.length; i++)
    for (let j = i + 1; j < names.length; j++) {
      const gaps = Object.values(VIEWS).map((m) => Math.abs(lightness(...hexOf(LIQUID[names[i]][tone]), m) - lightness(...hexOf(LIQUID[names[j]][tone]), m)));
      const held = HELD.includes(tone);
      const ok = gaps.every((g) => g >= STEP);
      if (held && !ok) failed++;
      console.log(`${held ? (ok ? 'ok    ' : 'FAIL  ') : 'seen  '}${pad(`${tone}: ${names[i]} and ${names[j]}`, 24)}${gaps.map((g) => pad(g.toFixed(1), 8)).join('')}`);
    }

console.log(`\n${rows.length} pairs from ${new Set(rows.map((r) => r.who)).size} pictures and the readouts`);
console.log(`says no states: ${silent.join(', ') || 'none'}`);
if (failed) {
  console.log(`\n${failed} failed`);
  process.exit(1);
}
