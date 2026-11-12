// The picture, apart from the liquid: pixel art drawn by hand in code onto two 2D canvases,
// one behind the liquid and one in front. It only draws what the game says; no rule lives here.
import { TILE, CELL, W, H, PX_W, PX_H, ROCK, METAL, GLASS, GRATE, DRAINPIT, LIP } from './level.js';
import { T } from './tuning.js';
import { C } from './palette.js';
import { drawText } from './font.js';

const SPRITE_KEY = { W: C.white, G: C.silver, D: C.slate, Y: C.yellow, R: C.red, P: C.plum };
// The player, facing right, with the jetpack on their back. The last three rows are the legs.
const BODY = [
  '...WWWWW..',
  '..WWWWWWW.',
  '..WWYYYYW.',
  '..WGYYYYW.',
  '..WWWWWWW.',
  'RR.GWWWG..',
  'RRWWWWWWW.',
  'RRWWWWWWG.',
  'PRWWWWWW..',
  'PR.WWWW...',
  '...GWWG...',
];
const LEGS = [
  ['...WW.WW..', '...WW.WW..', '..DD..DD..'],
  ['...WWWW...', '..WW..WW..', '.DD....DD.'],
  ['...WW.WW..', '...W..W...', '...DD.DD..'],
];
const VALVE = [
  ['....XXXX....', '..XX.XX.XX..', '.X...XX...X.', '.X...XX...X.', 'X....XX....X', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', 'X....XX....X', '.X...XX...X.', '.X...XX...X.', '..XX.XX.XX..', '....XXXX....'],
  ['....XXXX....', '..XX....XX..', '.XXX....XXX.', '.X.XX..XX.X.', 'X...XXXX...X', 'X....XX....X', 'X....XX....X', 'X...XXXX...X', '.X.XX..XX.X.', '.XXX....XXX.', '..XX....XX..', '....XXXX....'],
];

// A gem, and a sprout at each stage of its drink: wilted, standing, in bud, and in flower.
// Each sprout is drawn from its foot up, so the stages can be different heights.
export const GEM_KEY = { W: C.white, C: C.cyan, S: C.sky, B: C.blue };
export const GEM = ['..WCC..', '.WCCCS.', 'WCCCSSB', 'CCCSSSB', '.CSSSB.', '..SSB..', '...B...'];
export const PLANT_KEY = { t: C.teal, g: C.green, l: C.lime, r: C.red, o: C.orange, y: C.yellow, w: C.white };
const SPROUT = [
  ['...tt....', '..t..t...', '..t..o...', '..t......', '.tgt.....', '..g......'],
  ['.l.....l.', '.ll.g.ll.', '..llgll..', '....g....', '....g....', '....g....'],
  ['....y....', '...ygy...', '....g....', '.l..g....', '.ll.g..l.', '..llg.ll.', '....gll..', '....g....', '....g....'],
];
export const FLOWER = ['..rr.rr..', '.rorrror.', '.rryyyrr.', '..rywyr..', '.rryyyrr.', '.rorrror.', '..rr.rr..'];
const STALK = ['....g....', '.ll.g....', '..llg.ll.', '....gll..', '....g....'];
const DROP = ['.S.', '.S.', 'SSS', 'SWS', '.S.'];

export function sprite(ctx, rows, x, y, flip, key) {
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.') continue;
      ctx.fillStyle = typeof key === 'string' ? key : key[ch];
      ctx.fillRect(x + (flip ? row.length - 1 - c : c), y + r, 1, 1);
    }
  }
}

const hash = (x, y) => ((Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 0) % 97;

function canvasOf(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// The static level is painted once, at full size, and blitted by the camera each frame.
export function createArt(level) {
  const at = (tx, ty) => (tx < 0 || ty < 0 || tx >= W || ty >= H ? ROCK : level.tiles[ty * W + tx]);

  const backdrop = canvasOf(PX_W, PX_H);
  let x = backdrop.getContext('2d');
  x.fillStyle = C.night;
  x.fillRect(0, 0, PX_W, PX_H);
  x.fillStyle = C.brick;
  for (let row = 0; row * 8 < PX_H; row++) {
    x.fillRect(0, row * 8 + 7, PX_W, 1);
    for (let col = row % 2 ? 8 : 0; col < PX_W; col += 16) x.fillRect(col, row * 8, 1, 7);
  }
  for (const t of level.tanks) {
    x.fillStyle = C.deep;
    x.fillRect(t.x * TILE, t.y * TILE, t.w * TILE, t.h * TILE);
    // Struts to the roof, so a tank hangs from something.
    x.fillStyle = C.slate;
    x.fillRect((t.x - 1) * TILE + 3, 2 * TILE, 2, (t.y - 3) * TILE);
    x.fillRect((t.x + t.w) * TILE + 3, 2 * TILE, 2, (t.y - 3) * TILE);
  }
  // A trough is backed like a tank, so it reads as a thing that holds water even once it is empty.
  x.fillStyle = C.deep;
  for (const t of level.pools) x.fillRect(t.x * TILE, t.y * TILE, t.w * TILE, t.h * TILE);

  const tiles = canvasOf(PX_W, PX_H);
  x = tiles.getContext('2d');
  for (let ty = 0; ty < H; ty++) {
    for (let tx = 0; tx < W; tx++) {
      const t = at(tx, ty);
      const px = tx * TILE;
      const py = ty * TILE;
      const h = hash(tx, ty);
      if (t === ROCK) {
        const open = (dx, dy) => at(tx + dx, ty + dy) !== ROCK;
        const buried = !open(0, -1) && !open(0, 1) && !open(-1, 0) && !open(1, 0) && !open(-1, -1) && !open(1, -1) && !open(-1, 1) && !open(1, 1);
        x.fillStyle = buried ? C.deep : C.slate;
        x.fillRect(px, py, TILE, TILE);
        x.fillStyle = buried ? C.brick : C.deep;
        x.fillRect(px + (h % 7), py + ((h >> 3) % 7), 2, 1);
        if (h % 5 === 0) x.fillRect(px + ((h >> 2) % 6), py + (h % 6), 1, 2);
        if (open(1, 0)) {
          x.fillStyle = C.deep;
          x.fillRect(px + 7, py, 1, TILE);
        }
        if (open(-1, 0)) {
          x.fillStyle = C.steel;
          x.fillRect(px, py, 1, TILE);
        }
        if (open(0, 1)) {
          x.fillStyle = C.night;
          x.fillRect(px, py + 7, TILE, 1);
        }
        // Moss on anything that can be stood on.
        if (open(0, -1)) {
          x.fillStyle = C.green;
          x.fillRect(px, py, TILE, 1);
          x.fillStyle = C.teal;
          x.fillRect(px, py + 1, TILE, 1);
          x.fillRect(px + (h % 6), py + 2, 2, 1);
        }
      } else if (t === METAL) {
        x.fillStyle = C.steel;
        x.fillRect(px, py, TILE, TILE);
        x.fillStyle = C.silver;
        x.fillRect(px, py, TILE, 1);
        x.fillRect(px, py, 1, TILE);
        x.fillStyle = C.slate;
        x.fillRect(px, py + 7, TILE, 1);
        x.fillRect(px + 7, py, 1, TILE);
        x.fillRect(px + 3, py + 3, 2, 2);
      } else if (t === GLASS) {
        x.fillStyle = 'rgba(148,176,194,0.28)';
        x.fillRect(px, py, TILE, TILE);
        x.fillStyle = 'rgba(244,244,244,0.55)';
        x.fillRect(px + 1, py, 1, TILE);
        x.fillStyle = C.silver;
        if (at(tx, ty - 1) !== GLASS) x.fillRect(px, py, TILE, 1);
      } else if (t === GRATE) {
        x.fillStyle = C.silver;
        x.fillRect(px, py, TILE, 1);
        x.fillStyle = C.steel;
        for (let i = 0; i < TILE; i += 2) x.fillRect(px + i, py + 1, 1, 3);
      } else if (t === LIP) {
        x.fillStyle = C.silver;
        x.fillRect(px, py, 1, TILE);
        x.fillStyle = C.steel;
        x.fillRect(px + 1, py, 1, TILE);
        if (at(tx, ty - 1) !== LIP) {
          x.fillStyle = C.white;
          x.fillRect(px, py, CELL, 1);
        }
      } else if (t === DRAINPIT) {
        x.fillStyle = C.pitch;
        x.fillRect(px, py, TILE, TILE);
      }
    }
  }
  return { backdrop, tiles };
}

const snap = (v) => Math.round(v / CELL) * CELL;

// Behind the liquid: the wall, and the chains that tie each mechanism to what it moves.
export function drawBack(ctx, art, g, cam) {
  const L = g.level;
  ctx.drawImage(art.backdrop, -cam.x, -cam.y);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);

  const chain = (x, y0, y1) => {
    for (let y = y0; y < y1; y++) {
      ctx.fillStyle = y % 3 === 0 ? C.silver : C.steel;
      if (y % 3 !== 2) ctx.fillRect(x, y, 1, 1);
    }
  };
  const b = L.bucket;
  const by = b.y * TILE + snap(g.bucket.dy);
  const beam = 37 * TILE;
  chain(b.x * TILE + 3, beam, by);
  chain((b.x + b.w) * TILE - 4, beam, by);
  // The bucket's chain runs over to the gate, which rises as the bucket sinks.
  const gx = L.gate.x * TILE + 7;
  ctx.fillStyle = C.steel;
  ctx.fillRect((b.x + b.w) * TILE - 4, beam, gx - (b.x + b.w) * TILE + 5, 1);
  chain(gx, beam, L.gate.y * TILE);

  // The well's level is what the lift runs on, so a pipe joins them.
  ctx.fillStyle = C.slate;
  ctx.fillRect((L.well.x + L.well.w + 1) * TILE, L.lift.y * TILE - 4, (L.lift.x - L.well.x - L.well.w - 1) * TILE, 3);

  ctx.restore();
}

function drawWheel(ctx, cx, cy, r, angle) {
  const dot = (x, y, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  };
  for (let i = 0; i < 180; i++) {
    const a = (i / 180) * Math.PI * 2;
    dot(cx + Math.cos(a) * r, cy + Math.sin(a) * r, C.orange);
    dot(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6), C.red);
  }
  for (let k = 0; k < 8; k++) {
    const a = angle + (k * Math.PI) / 4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    for (let d = 3; d < r; d++) dot(cx + ca * d, cy + sa * d, C.orange);
    for (let w = -4; w <= 4; w++) dot(cx + ca * r - sa * w, cy + sa * r + ca * w, C.yellow);
  }
  ctx.fillStyle = C.slate;
  ctx.fillRect(cx - 2, cy - 2, 5, 5);
  ctx.fillStyle = C.silver;
  ctx.fillRect(cx - 1, cy - 1, 3, 3);
}

function drawBars(ctx, r, open) {
  const h = snap(r.h * TILE * (1 - open));
  if (h <= 0) return;
  const x = r.x * TILE;
  const y = r.y * TILE;
  ctx.fillStyle = C.steel;
  ctx.fillRect(x, y, r.w * TILE, h);
  ctx.fillStyle = C.silver;
  for (let i = 1; i < r.w * TILE; i += 4) ctx.fillRect(x + i, y, 2, h);
  ctx.fillStyle = C.slate;
  for (let j = 5; j < h; j += 8) ctx.fillRect(x, y + j, r.w * TILE, 1);
  ctx.fillStyle = C.white;
  ctx.fillRect(x, y + h - 1, r.w * TILE, 1);
}

function drawPlayer(ctx, p, time) {
  const x = Math.round(p.x);
  const y = Math.round(p.y);
  const flip = p.facing < 0;
  sprite(ctx, BODY, x, y, flip, SPRITE_KEY);
  const legs = p.onGround ? (p.walk ? LEGS[1 + (Math.floor(p.walk) % 2)] : LEGS[0]) : LEGS[2];
  sprite(ctx, legs, x, y + BODY.length, flip, SPRITE_KEY);
  if (p.thrusting) {
    const fx = flip ? x + 8 : x;
    const len = 3 + (Math.floor(time * 30) % 3);
    ctx.fillStyle = C.yellow;
    ctx.fillRect(fx, y + 10, 2, len - 1);
    ctx.fillStyle = C.orange;
    ctx.fillRect(fx, y + 9 + len, 2, 2);
    ctx.fillStyle = C.white;
    ctx.fillRect(fx + (Math.floor(time * 60) % 2), y + 10, 1, 1);
  }
}

// A gem bobs, each a little out of step with the next, and now and then catches the light.
function drawGem(ctx, gem, time) {
  const x = gem.x - 3;
  const y = gem.y - 3 + Math.round(Math.sin(time * 3 + gem.x * 0.05) * 1.5);
  sprite(ctx, GEM, x, y, false, GEM_KEY);
  const glint = Math.floor(time * 8 + gem.x) % 24;
  if (glint < 3) {
    ctx.fillStyle = C.white;
    ctx.fillRect(x + 1 + glint, y - 2 + glint, 1, 3);
    ctx.fillRect(x + glint, y - 1 + glint, 3, 1);
  }
}

// A sprout stands taller the more it has drunk, so water thrown at it is seen to count. Until
// it flowers a drop hangs over it, which is all the asking it does.
function drawSprout(ctx, s, time) {
  const foot = s.y + T.sproutH / 2;
  const x = s.x - 4;
  if (s.open) {
    const sway = Math.round(Math.sin(time * 2 + s.x * 0.1));
    sprite(ctx, STALK, x, foot - STALK.length, false, PLANT_KEY);
    sprite(ctx, FLOWER, x + sway, foot - STALK.length - FLOWER.length, false, PLANT_KEY);
    return;
  }
  const rows = SPROUT[s.water <= 0 ? 0 : s.water < 0.5 ? 1 : 2];
  sprite(ctx, rows, x, foot - rows.length, false, PLANT_KEY);
  if (Math.floor(time * 1.6 + s.x) % 3 !== 0) sprite(ctx, DROP, s.x - 1, foot - rows.length - 8 + (Math.floor(time * 3.2 + s.x) % 2), false, GEM_KEY);
}

// In front of the liquid: the level, everything that moves, and the player.
export function drawFront(ctx, art, g, cam) {
  const L = g.level;
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);

  // The wheel sits behind the tiles so its lower edge tucks into the grate.
  drawWheel(ctx, L.wheel.cx, L.wheel.cy, L.wheel.r, g.wheel.angle);
  ctx.drawImage(art.tiles, 0, 0);

  L.plugs.forEach((pl, i) => {
    if (g.valves[i].open) return;
    ctx.fillStyle = C.silver;
    ctx.fillRect(pl.x * TILE, pl.y * TILE, pl.w * TILE, TILE);
    ctx.fillStyle = C.red;
    ctx.fillRect(pl.x * TILE, pl.y * TILE + 3, pl.w * TILE, 2);
  });

  for (const s of g.blooms.list) drawSprout(ctx, s, g.time);
  for (const gem of g.gems.list) if (!gem.taken) drawGem(ctx, gem, g.time);

  drawBars(ctx, L.gate, g.gate.open);
  drawBars(ctx, L.door, g.door.open);

  // The bucket, with a mark on its side that fills as it does.
  const b = L.bucket;
  const bx = b.x * TILE;
  const by = b.y * TILE + snap(g.bucket.dy);
  ctx.fillStyle = C.red;
  ctx.fillRect(bx, by, TILE, b.h * TILE);
  ctx.fillRect(bx + (b.w - 1) * TILE, by, TILE, b.h * TILE);
  ctx.fillRect(bx, by + (b.h - 1) * TILE, b.w * TILE, TILE);
  ctx.fillStyle = C.orange;
  ctx.fillRect(bx, by, TILE, 1);
  ctx.fillRect(bx + (b.w - 1) * TILE, by, TILE, 1);
  ctx.fillRect(bx, by, 1, b.h * TILE);
  ctx.fillStyle = C.plum;
  ctx.fillRect(bx, by + b.h * TILE - 1, b.w * TILE, 1);
  ctx.fillRect(bx + b.w * TILE - 1, by, 1, b.h * TILE);
  const mark = Math.round((b.h - 2) * TILE * g.bucket.fill);
  ctx.fillStyle = C.night;
  ctx.fillRect(bx + 3, by + TILE, 2, (b.h - 2) * TILE);
  ctx.fillStyle = g.bucket.full ? C.lime : C.yellow;
  ctx.fillRect(bx + 3, by + (b.h - 1) * TILE - mark, 2, mark);

  // The lift on its piston, with a lamp that is lit once the well can send it to the top.
  const lf = L.lift;
  const lx = lf.x * TILE;
  const ly = lf.y * TILE - snap(g.lift.rise);
  ctx.fillStyle = C.steel;
  ctx.fillRect(lx + lf.w * 4 - 2, ly + TILE, 4, (lf.y + 1) * TILE - ly - TILE);
  ctx.fillStyle = C.orange;
  ctx.fillRect(lx, ly, lf.w * TILE, TILE);
  ctx.fillStyle = C.yellow;
  ctx.fillRect(lx, ly, lf.w * TILE, 2);
  ctx.fillStyle = C.plum;
  ctx.fillRect(lx, ly + TILE - 1, lf.w * TILE, 1);
  ctx.fillStyle = g.lift.charge >= 1 ? C.lime : g.lift.charge > 0 ? C.yellow : C.red;
  ctx.fillRect(lx + lf.w * 4 - 1, ly + 3, 2, 2);

  g.valves.forEach((v, i) => {
    const turning = v.open && v.spin < 1;
    const frame = turning ? Math.floor(v.spin * 8) % 2 : 0;
    const blink = !v.open && Math.floor(g.time * 2.5 + i) % 2 === 0;
    ctx.fillStyle = C.steel;
    ctx.fillRect(v.x + 7, v.y - TILE, 2, TILE + 2);
    sprite(ctx, VALVE[frame], v.x + 2, v.y + 2, false, v.open ? C.lime : blink ? C.orange : C.red);
    ctx.fillStyle = C.white;
    ctx.fillRect(v.x + 7, v.y + 7, 2, 2);
  });

  const e = L.exit;
  ctx.fillStyle = C.green;
  ctx.fillRect(e.x, e.y, e.w, e.h);
  ctx.fillStyle = C.night;
  ctx.fillRect(e.x + 3, e.y + 3, e.w - 6, e.h - 3);
  ctx.fillStyle = C.lime;
  ctx.fillRect(e.x, e.y, e.w, 1);
  ctx.fillRect(e.x + 3 + ((Math.floor(g.time * 6) * 5) % (e.w - 7)), e.y + 6 + ((Math.floor(g.time * 6) * 11) % (e.h - 10)), 1, 1);
  drawText(ctx, 'EXIT', e.x + 5, e.y - 8, C.lime);

  drawPlayer(ctx, g.player, g.time);
  ctx.restore();
}
