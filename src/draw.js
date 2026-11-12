// The picture, apart from the liquid: pixel art drawn by hand in code onto two 2D canvases,
// one behind the liquid and one in front. It only draws what the game says; no rule lives here.
//
// What never moves is painted once by `createArt`, onto canvases the size of the level: the
// wall behind (masonry near the rock, open to the depths further out), and the tiles in front.
// Two layers of far-off machinery are painted too, smaller, and slid less than the level as the
// camera moves, so the cave has depth. What moves is drawn each frame, and only where the screen
// can see it, in whole pixels, with `fillRect` and `drawImage` and nothing dearer.
//
// Everything is drawn from the level's data and the game's state. The one memory the drawing
// keeps of its own is in the art (a landing, to squash the player, and the well's float, eased),
// and it moves only when the game's clock does, so the same states draw the same picture.
import { TILE, CELL, W, H, PX_W, PX_H, ROCK, METAL, GLASS, GRATE, DRAINPIT, LIP, FLAP, EMPTY } from './level.js';
import { T } from './tuning.js';
import { C } from './palette.js';
import { drawText } from './font.js';
import { fixtures } from './lights.js';

// The drawing's knobs.
export const DRAW = {
  // The dark rim cast on the wall round the rock: how deep under a ledge, and how wide beside it.
  rimUnder: 3,
  rimSide: 2,
  // The golden gem's sparkles: how many go round it, how far out, and how many turns a second.
  goldSparks: 3,
  goldOrbit: 8,
  goldTurn: 0.35,
  // The view the parallax layers are painted to cover, in game pixels.
  view: [480, 270],
  // How far each backdrop layer moves for a pixel of the camera: the far hall, then the pipes.
  far: 0.25,
  mid: 0.55,
  // The most rectangles one frame may draw, back and front together, effects apart. A phone's
  // 2D canvas fills a few thousand small rectangles a frame without trouble; this keeps the
  // drawing well under that, and tools/drawn.mjs holds every state to it.
  rectsAFrame: 700,
  // A landing squashes the player for this long, by a pixel, or two from a fall this fast.
  squash: 0.14,
  squashFrom: 90,
  squashHard: 220,
  // The player blinks every so often, for a moment, and breathes while standing.
  blinkEvery: 3.3,
  blinkFor: 0.12,
  breath: 1.4,
  // How many turns of the waterwheel are painted for an eighth of a turn, and the well's float's ease.
  wheelFrames: 12,
  floatEase: 4,
};

// The player, facing right, with the jetpack on their back, in three parts drawn one over the
// other so the poses can be put together: a head, a body with its arms, and legs. W is the suit,
// G its gloves and seams, D the boots, Y the visor, N the eye, R and P the pack, L its lamp.
const SPRITE_KEY = { W: C.white, G: C.silver, D: C.slate, Y: C.yellow, R: C.red, P: C.plum, N: C.night, L: C.lime, O: C.orange, S: C.steel };
const HEAD = ['...WWWWW..', '..WWWWWWW.', '..GWYYYYW.', '..GGYYNYW.', '..GWWWWWG.'];
const HEAD_BLINK = ['...WWWWW..', '..WWWWWWW.', '..GWYYYYW.', '..GGYYYYW.', '..GWWWWWG.'];
// The body's six rows, with the near arm: hanging, swung forward, swung back, reaching up, and
// two strokes of a paddle. Column nought and one are the pack.
const BODY = {
  idle: ['RR.GWWWG..', 'RLGWWWWW..', 'RRGWWWWWW.', 'PRGWWWWWG.', 'PR.DSSD...', '...GWWG...'],
  fwd: ['RR.GWWWG..', 'RLGWWWWW..', 'RRGWWWWWWG', 'PRGWWWWG..', 'PR.DSSD...', '...GWWG...'],
  back: ['RR.GWWWG..', 'RLGWWWWW..', 'RRGWWWWG..', 'PRGGWWWW..', 'PR.DSSD...', '...GWWG...'],
  up: ['RR.GWWWGW.', 'RLGWWWWW..', 'RRGWWWWG..', 'PRGWWWWG..', 'PR.DSSD...', '...GWWG...'],
  strokeA: ['RR.GWWWG.G', 'RLGWWWWWW.', 'RRGWWWWG..', 'PRGWWWWG..', 'PR.DSSD...', '...GWWG...'],
  strokeB: ['RR.GWWWG..', 'RLGWWWWW..', 'RRGWWWWG..', 'PRGWWWWWWG', 'PR.DSSD...', '...GWWG...'],
};
// Three rows of legs. The far leg is in silver, so a stride reads as two legs and not one.
const LEGS = {
  stand: ['...WW.WW..', '...WW.WW..', '...DD.DDD.'],
  run: [
    ['...GWWWW..', '..GG...WW.', '.DD.....DD'],
    ['...WWWG...', '...WW.G...', '...DDDD...'],
    ['...WWWGG..', '..WW...GG.', '.DD.....DD'],
    ['...GWWW...', '...G.WW...', '...DDDD...'],
  ],
  rise: ['...WWWW...', '..WWWW....', '..DDDD....'],
  hover: ['...WW.WW..', '..WW..WW..', '..DD..DD..'],
  fall: ['..WW..WW..', '.WW....WW.', '.DD....DD.'],
  kick: [
    ['...WW.WW..', '..WW...WW.', '.DD.....D.'],
    ['...WWWW...', '...WW.WW..', '...DD..DD.'],
  ],
  squat: ['..WWWWWW..', '.DDD..DDD.'],
};
const VALVE = [
  ['....XXXX....', '..XX.XX.XX..', '.X...XX...X.', '.X...XX...X.', 'X....XX....X', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', 'X....XX....X', '.X...XX...X.', '.X...XX...X.', '..XX.XX.XX..', '....XXXX....'],
  ['....XXXX....', '..XX....XX..', '.XXX....XXX.', '.X.XX..XX.X.', 'X...XXXX...X', 'X....XX....X', 'X....XX....X', 'X...XXXX...X', '.X.XX..XX.X.', '.XXX....XXX.', '..XX....XX..', '....XXXX....'],
];
const LANTERN = ['.SSS.', 'SYYYS', 'SYWYS', 'SOYOS', '.SSS.'];
const LANTERN_KEY = { S: C.steel, Y: C.yellow, W: C.white, O: C.orange };

// A gem, and a sprout at each stage of its drink: wilted, standing, in bud, and in flower.
// Each sprout is drawn from its foot up, so the stages can be different heights.
export const GEM_KEY = { W: C.white, C: C.cyan, S: C.sky, B: C.blue };
export const GEM = ['..WCC..', '.WCCCS.', 'WCCCSSB', 'CCCSSSB', '.CSSSB.', '..SSB..', '...B...'];
// The golden gem: bigger than a gem, cut deeper, and in the warm colours, so it is seen at a
// glance to be the prize at the end of the secret. A small one marks it on the readouts.
export const GOLD_KEY = { W: C.white, Y: C.yellow, O: C.orange, R: C.red, P: C.plum };
export const GOLD = ['...WWY...', '..WYYYO..', '.WYWYYYO.', 'WYYYYYOOO', 'YYYYYOOOR', '.OYYOOOR.', '..OOORR..', '...ORP...', '....P....'];
export const GOLD_SMALL = ['.WYO.', 'WYYOO', 'YYOOR', '.OOR.', '..R..'];
export const PLANT_KEY = { t: C.teal, g: C.green, l: C.lime, r: C.red, o: C.orange, y: C.yellow, w: C.white };
const SPROUT = [
  ['...tt....', '..t..t...', '..t..o...', '..t......', '.tgt.....', '..g......'],
  ['.l.....l.', '.ll.g.ll.', '..llgll..', '....g....', '....g....', '....g....'],
  ['....y....', '...ygy...', '....g....', '.l..g....', '.ll.g..l.', '..llg.ll.', '....gll..', '....g....', '....g....'],
];
export const FLOWER = ['..rr.rr..', '.rorrror.', '.rryyyrr.', '..rywyr..', '.rryyyrr.', '.rorrror.', '..rr.rr..'];
const STALK = ['....g....', '.ll.g....', '..llg.ll.', '....gll..', '....g....'];
const DROP = ['.S.', '.S.', 'SSS', 'SWS', '.S.'];

// Draws rows of letters as pixels, a run of one colour in a row as one rectangle.
export function sprite(ctx, rows, x, y, flip, key) {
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

const hash = (x, y) => ((Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 0) % 97;
const snap = (v) => Math.round(v / CELL) * CELL;
const fract = (v) => v - Math.floor(v);

function canvasOf(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// A line of pixels, for painting what is painted once: struts, legs, arcs.
function line(x, x0, y0, x1, y1, colour, thick = 1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  x.fillStyle = colour;
  for (let i = 0; i <= n; i++) x.fillRect(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), thick, thick);
}

// The far hall: an arcade of great arches on piers, a gallery across it, and the dark beyond.
// It is barely lighter than the night, so it sits far back; the lamps pick it out.
function paintFar(x, w, h) {
  x.fillStyle = C.pitch;
  x.fillRect(0, 0, w, h);
  const span = 112;
  const pier = 18;
  const tiers = [
    { top: 0, crown: 26, base: 150 },
    { top: 150, crown: 176, base: h },
  ];
  for (const t of tiers) {
    x.fillStyle = C.night;
    x.fillRect(0, t.top, w, t.base - t.top);
    // Courses of stone, offset a row at a time.
    x.fillStyle = C.pitch;
    for (let y = t.top + 7; y < t.base; y += 9) x.fillRect(0, y, w, 1);
    for (let y = t.top, k = 0; y < t.base; y += 9, k++) for (let c = (k % 2) * 14; c < w; c += 28) x.fillRect(c, y, 1, 7);
    const a = (span - pier) / 2;
    const spring = t.crown + a;
    for (let p = 0; p < w + span; p += span) {
      const cx = p + pier + a;
      for (let y = t.crown; y < t.base - 6; y++) {
        const hw = y >= spring ? a : Math.round(Math.sqrt(a * a - (spring - y) * (spring - y)));
        if (hw <= 0) continue;
        x.fillStyle = C.pitch;
        x.fillRect(cx - hw, y, hw * 2, 1);
        // The arch's own edge catches what light there is.
        x.fillStyle = C.brick;
        x.fillRect(cx - hw - 1, y, 1, 1);
      }
      // Further piers seen through the arch, fainter still.
      x.fillStyle = C.brick;
      x.fillRect(cx - 4, spring + 4, 8, t.base - spring - 10);
      x.fillRect(cx - a + 6, spring + 14, 3, t.base - spring - 20);
      x.fillRect(cx + a - 9, spring + 14, 3, t.base - spring - 20);
      // A keystone, and the pier's lit edge.
      x.fillStyle = C.brick;
      x.fillRect(cx - 2, t.crown - 4, 5, 4);
      x.fillRect(p, t.top, 1, t.base - t.top);
    }
    // The gallery's rail along the foot of the tier.
    x.fillStyle = C.brick;
    x.fillRect(0, t.base - 6, w, 2);
    x.fillStyle = C.brick;
    for (let c = 0; c < w; c += 6) x.fillRect(c, t.base - 4, 1, 4);
  }
}

// The pipes: a middle distance of mains and drops, flanged and bolted, and the odd great gear,
// a step lighter than the hall so they stand in front of it, and a step darker than the rock,
// whose colour is kept for what can be stood on.
function paintMid(x, w, h) {
  const pipe = (x0, y0, len, across) => {
    const [px, py, pw, ph] = across ? [x0, y0, len, 7] : [x0, y0, 7, len];
    x.fillStyle = C.brick;
    x.fillRect(px, py, pw, ph);
    x.fillStyle = C.deep;
    if (across) x.fillRect(px, py + 1, pw, 1);
    else x.fillRect(px + 1, py, 1, ph);
    x.fillStyle = C.night;
    if (across) x.fillRect(px, py + 6, pw, 1);
    else x.fillRect(px + 6, py, 1, ph);
    // Flanges along it, every so far.
    for (let d = 20; d < len - 4; d += 44) {
      x.fillStyle = C.deep;
      if (across) x.fillRect(px + d, py - 1, 3, 9);
      else x.fillRect(px - 1, py + d, 9, 3);
      x.fillStyle = C.slate;
      if (across) x.fillRect(px + d + 1, py, 1, 1);
      else x.fillRect(px, py + d + 1, 1, 1);
    }
  };
  // Mains across the level at a few heights, each broken and turned down at its ends.
  const mains = [38, 132, 238, 330];
  mains.forEach((y, i) => {
    for (let s = 0; s < w; s += 300) {
      const h0 = hash(s + i * 7, y);
      const x0 = s + (h0 % 40);
      const len = 170 + (h0 % 90);
      if (y >= h - 8) continue;
      pipe(x0, y, len, true);
      const drop = Math.min(h - y - 8, 40 + ((h0 * 3) % 80));
      pipe(x0 + len - 7, y + 7, drop, false);
      x.fillStyle = C.deep;
      x.fillRect(x0 + len - 9, y + 5, 11, 3);
    }
  });
  // Tall drops from the roof.
  for (let s = 60; s < w; s += 190) {
    const h0 = hash(s, 3);
    pipe(s + (h0 % 50), 0, 60 + (h0 % 140), false);
  }
  // Gears, half hidden, with their teeth.
  for (let s = 140; s < w; s += 420) {
    const h0 = hash(s, 11);
    const cx = s + (h0 % 80);
    const cy = 80 + ((h0 * 5) % Math.max(1, h - 160));
    const r = 18 + (h0 % 10);
    for (let y = -r - 3; y <= r + 3; y++) {
      for (let xx = -r - 3; xx <= r + 3; xx++) {
        const d = Math.sqrt(xx * xx + y * y);
        const a = Math.atan2(y, xx);
        const tooth = Math.cos(a * 12) > 0.3;
        if (d > r + (tooth ? 3 : 0) || d < 4) continue;
        const ring = d > r - 3 || (d > 6 && d < 8);
        const spoke = Math.abs(Math.sin(a * 3)) < 0.12;
        if (!ring && !spoke) continue;
        x.fillStyle = d > r - 1 && y < 0 ? C.deep : C.brick;
        x.fillRect(cx + xx, cy + y, 1, 1);
      }
    }
  }
}

// The masonry of the wall behind the level, where it is near enough the rock to be seen, and
// worn away towards the open middle of each chamber, where the depths show through.
function paintWall(x, level, at) {
  // How far each open tile is from the rock, in tiles, up to a few.
  const far = 6;
  const dist = new Uint8Array(W * H).fill(far);
  const queue = [];
  for (let ty = 0; ty < H; ty++)
    for (let tx = 0; tx < W; tx++)
      if (at(tx, ty) === ROCK) {
        dist[ty * W + tx] = 0;
        queue.push(ty * W + tx);
      }
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q];
    const tx = i % W;
    const ty = (i - tx) / W;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const nx = tx + dx;
        const ny = ty + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (dist[j] > dist[i] + 1) {
          dist[j] = dist[i] + 1;
          queue.push(j);
        }
      }
  }
  const inside = (px, py, boxes) => boxes.some((t) => px >= t.x * TILE && px < (t.x + t.w) * TILE && py >= t.y * TILE && py < (t.y + t.h) * TILE);
  const held = [...level.tanks, ...level.pools];
  for (let row = 0; row * 8 < PX_H; row++) {
    for (let col = row % 2 ? -8 : 0; col < PX_W; col += 16) {
      const cx = col + 8;
      const cy = row * 8 + 4;
      const tx = Math.min(W - 1, Math.max(0, Math.floor(cx / TILE)));
      const ty = Math.floor(cy / TILE);
      const d = dist[ty * W + tx];
      const h = hash(col + 1000, row);
      const reach = 2 + (h % 3 === 0 ? 1 : 0) + (h % 7 === 0 ? 1 : 0);
      if (d > reach || inside(cx, cy, held)) continue;
      // A brick at the worn edge is often missing, or half there.
      const edge = d === reach;
      if (edge && h % 2) continue;
      const bw = edge && h % 3 === 0 ? 8 : 15;
      // The bricks are a step under the rock in tone, and their lit edge is the rock's shadow
      // colour, not its face: the face is kept for what can be stood on.
      x.fillStyle = h % 5 === 0 ? C.night : C.brick;
      x.fillRect(col, row * 8, bw, 7);
      x.fillStyle = C.deep;
      if (h % 3 !== 1) x.fillRect(col, row * 8, bw, 1);
      x.fillStyle = C.pitch;
      x.fillRect(col, row * 8 + 6, bw, 1);
      // Now and then a crack.
      if (h % 11 === 0) {
        x.fillStyle = C.night;
        x.fillRect(col + 4, row * 8 + 1, 1, 2);
        x.fillRect(col + 5, row * 8 + 3, 1, 2);
        x.fillRect(col + 6, row * 8 + 4, 2, 1);
      }
    }
  }
}

// A dark rim on the wall round every face of rock, deeper under a ledge than beside it, so the
// edge of anything that can be stood on is cut out of whatever is behind it, lit or not.
function paintRims(x, at) {
  x.fillStyle = C.pitch;
  for (let ty = 0; ty < H; ty++)
    for (let tx = 0; tx < W; tx++) {
      if (at(tx, ty) !== ROCK) continue;
      const px = tx * TILE;
      const py = ty * TILE;
      if (at(tx, ty + 1) === EMPTY) x.fillRect(px - 1, py + TILE, TILE + 2, DRAW.rimUnder);
      if (at(tx - 1, ty) === EMPTY) x.fillRect(px - DRAW.rimSide, py, DRAW.rimSide, TILE);
      if (at(tx + 1, ty) === EMPTY) x.fillRect(px + TILE, py, DRAW.rimSide, TILE);
    }
}

// A tank's back plate: riveted panels, and a scale of marks up its side that the water is seen
// against, so a tank's level is read from the water itself and not from anything made up.
function paintTankBack(x, t) {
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

// The static level is painted once, at full size, and blitted by the camera each frame.
export function createArt(level) {
  const at = (tx, ty) => (tx < 0 || ty < 0 || tx >= W || ty >= H ? ROCK : level.tiles[ty * W + tx]);
  const fix = fixtures(level);
  const [vw, vh] = DRAW.view;

  const farW = vw + Math.ceil((PX_W - vw) * DRAW.far) + 2;
  const farH = vh + Math.ceil((PX_H - vh) * DRAW.far) + 2;
  const far = canvasOf(farW, farH);
  paintFar(far.getContext('2d'), farW, farH);
  const midW = vw + Math.ceil((PX_W - vw) * DRAW.mid) + 2;
  const midH = vh + Math.ceil((PX_H - vh) * DRAW.mid) + 2;
  const mid = canvasOf(midW, midH);
  paintMid(mid.getContext('2d'), midW, midH);

  // The wall behind the level, and everything fixed to it.
  const backdrop = canvasOf(PX_W, PX_H);
  let x = backdrop.getContext('2d');
  paintWall(x, level, at);
  paintRims(x, at);
  for (const t of level.tanks) {
    paintTankBack(x, t);
    // Struts up to whatever is above, so a tank hangs from something.
    for (const sx of [(t.x - 1) * TILE + 3, (t.x + t.w) * TILE + 3]) {
      let ty = t.y - 2;
      while (ty > 0 && at(Math.floor(sx / TILE), ty) === EMPTY) ty--;
      const top = (ty + 1) * TILE;
      const bottom = (t.y - 1) * TILE;
      if (bottom <= top) continue;
      x.fillStyle = C.slate;
      x.fillRect(sx, top, 2, bottom - top);
      x.fillStyle = C.steel;
      x.fillRect(sx, top, 1, bottom - top);
      for (let y = top + 6; y < bottom; y += 12) x.fillRect(sx - 1, y, 4, 1);
    }
  }
  // A trough is backed like a tank, so it reads as a thing that holds water even once it is empty.
  for (const t of level.pools) paintTankBack(x, t);
  paintRigBack(x, level, fix);
  paintLiftBack(x, level.lift);
  paintWheelBack(x, level.wheel, at);
  paintWellBack(x, level.well, level.lift);
  paintPitBack(x, level.pit);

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
        // A crack across an exposed face, here and there.
        if (!buried && h % 9 === 0) {
          x.fillStyle = C.night;
          x.fillRect(px + 1, py + 2 + (h % 3), 2, 1);
          x.fillRect(px + 3, py + 3 + (h % 3), 1, 2);
          x.fillRect(px + 4, py + 5 + (h % 3) - 1, 2, 1);
        }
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
          // Moss hangs from a roof in strands, longer where it is damp enough to grow.
          if (at(tx, ty + 1) === EMPTY && h % 3 === 0) {
            const len = 2 + (h % 5);
            x.fillStyle = C.teal;
            x.fillRect(px + (h % 6), py + 8, 1, len);
            x.fillRect(px + ((h >> 2) % 7), py + 8, 1, Math.max(1, len - 2));
            x.fillStyle = C.green;
            x.fillRect(px + (h % 6), py + 8, 1, 1);
          }
        }
        // Moss on anything that can be stood on, with a tuft standing up from it now and then.
        if (open(0, -1)) {
          x.fillStyle = C.green;
          x.fillRect(px, py, TILE, 1);
          x.fillStyle = C.teal;
          x.fillRect(px, py + 1, TILE, 1);
          x.fillRect(px + (h % 6), py + 2, 2, 1);
          if (at(tx, ty - 1) === EMPTY && h % 4 === 1) {
            x.fillStyle = C.green;
            x.fillRect(px + (h % 7), py - 1, 1, 1);
            x.fillRect(px + ((h >> 1) % 7), py - 2, 1, 2);
            x.fillStyle = C.lime;
            x.fillRect(px + ((h >> 1) % 7), py - 2, 1, 1);
          }
        }
      } else if (t === METAL) {
        // Riveted plate: lit on its top and left, shadowed on its bottom and right.
        x.fillStyle = C.steel;
        x.fillRect(px, py, TILE, TILE);
        x.fillStyle = C.silver;
        x.fillRect(px, py, TILE, 1);
        x.fillRect(px, py, 1, TILE);
        x.fillStyle = C.slate;
        x.fillRect(px, py + 7, TILE, 1);
        x.fillRect(px + 7, py, 1, TILE);
        x.fillStyle = C.deep;
        x.fillRect(px + 2, py + 2, 1, 1);
        x.fillRect(px + 5, py + 5, 1, 1);
        x.fillStyle = C.silver;
        x.fillRect(px + 2, py + 5, 1, 1);
        x.fillRect(px + 5, py + 2, 1, 1);
        // A tank's rim is capped.
        if (at(tx, ty - 1) === EMPTY) {
          x.fillStyle = C.white;
          x.fillRect(px, py, TILE, 1);
          x.fillStyle = C.silver;
          x.fillRect(px - 1, py + 1, TILE + 2, 1);
        }
      } else if (t === GLASS) {
        x.fillStyle = 'rgba(148,176,194,0.28)';
        x.fillRect(px, py, TILE, TILE);
        x.fillStyle = 'rgba(244,244,244,0.55)';
        x.fillRect(px + 1, py, 1, TILE);
        x.fillStyle = C.silver;
        if (at(tx, ty - 1) !== GLASS) x.fillRect(px, py, TILE, 1);
        // The glass is held in a frame, banded every so often.
        if (ty % 4 === 0) {
          x.fillStyle = C.steel;
          x.fillRect(px, py, TILE, 1);
        }
      } else if (t === GRATE) {
        x.fillStyle = C.silver;
        x.fillRect(px, py, TILE, 1);
        x.fillStyle = C.steel;
        for (let i = 0; i < TILE; i += 2) x.fillRect(px + i, py + 1, 1, 3);
        x.fillStyle = C.slate;
        x.fillRect(px, py + 4, TILE, 1);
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
  level.plugs.forEach((pl, i) => paintSpout(x, pl, level.valves[i]));
  for (const r of [level.gate, level.door]) if (r) paintFrame(x, r);
  paintWheelFront(x, level.wheel, level.plugs);
  if (fix.wheelLamp) sprite(x, LANTERN, fix.wheelLamp.x - 2, fix.wheelLamp.y - 2, false, LANTERN_KEY);

  return {
    far,
    mid,
    backdrop,
    tiles,
    wheel: level.wheel ? paintWheelFrames(level.wheel) : null,
    chains: findChains(level, at),
    fix,
    flaps: findFlaps(at),
    // What the drawing remembers, moved on only when the game's clock is.
    memory: { time: -1, ground: true, fall: 0, landAt: -9, land: 0, float: null },
  };
}

// Under each plug, the mouth the water will pour from, and a rod from its valve to the plug,
// so it can be seen which valve lets out which tank.
function paintSpout(x, pl, v) {
  const x0 = pl.x * TILE;
  const x1 = (pl.x + pl.w) * TILE;
  const y = (pl.y + 1) * TILE;
  x.fillStyle = C.slate;
  x.fillRect(x0 - 3, y, 3, 4);
  x.fillRect(x1, y, 3, 4);
  x.fillStyle = C.silver;
  x.fillRect(x0 - 3, y, 3, 1);
  x.fillRect(x1, y, 3, 1);
  x.fillStyle = C.steel;
  x.fillRect(x0 - 1, y + 1, 1, 3);
  x.fillRect(x1, y + 1, 1, 3);
  if (!v) return;
  const sx = v.x + v.w / 2;
  const near = sx < x0 ? x0 - 3 : x1 + 3;
  const a = Math.min(sx, near);
  const b = Math.max(sx, near);
  x.fillStyle = C.steel;
  x.fillRect(a, y + 1, b - a, 2);
  x.fillStyle = C.silver;
  x.fillRect(a, y + 1, b - a, 1);
}

// A gate's frame: posts either side it runs in, and a lintel it rises into.
function paintFrame(x, r) {
  const x0 = r.x * TILE;
  const x1 = (r.x + r.w) * TILE;
  const y0 = r.y * TILE;
  const y1 = (r.y + r.h) * TILE;
  for (const px of [x0 - 3, x1]) {
    x.fillStyle = C.slate;
    x.fillRect(px, y0 - 2, 3, y1 - y0 + 2);
    x.fillStyle = C.steel;
    x.fillRect(px + 1, y0 - 2, 1, y1 - y0 + 2);
    x.fillStyle = C.silver;
    for (let y = y0 + 3; y < y1; y += 10) x.fillRect(px + 1, y, 1, 1);
  }
  x.fillStyle = C.slate;
  x.fillRect(x0 - 4, y0 - 5, x1 - x0 + 8, 4);
  x.fillStyle = C.silver;
  x.fillRect(x0 - 4, y0 - 5, x1 - x0 + 8, 1);
  x.fillStyle = C.yellow;
  for (let px = x0 - 2; px < x1 + 3; px += 4) x.fillRect(px, y0 - 3, 2, 1);
}

// The bucket's beam, under what is above it, and the bracket at each end its pulleys turn on.
function paintRigBack(x, level, fix) {
  const b = level.bucket;
  if (!b || fix.beam === null) return;
  const x0 = b.x * TILE - 4;
  const x1 = level.gate ? level.gate.x * TILE : (b.x + b.w) * TILE + 4;
  const y = fix.beam;
  x.fillStyle = C.slate;
  x.fillRect(x0, y, x1 - x0, 4);
  x.fillStyle = C.steel;
  x.fillRect(x0, y, x1 - x0, 1);
  x.fillStyle = C.deep;
  x.fillRect(x0, y + 3, x1 - x0, 1);
  // A truss of diagonals under it.
  x.fillStyle = C.slate;
  for (let px = x0; px < x1 - 6; px += 8) {
    x.fillRect(px + 1, y + 4, 1, 1);
    x.fillRect(px + 2, y + 5, 1, 1);
    x.fillRect(px + 3, y + 6, 2, 1);
    x.fillRect(px + 5, y + 5, 1, 1);
    x.fillRect(px + 6, y + 4, 1, 1);
  }
  x.fillStyle = C.steel;
  x.fillRect(x0, y + 6, x1 - x0, 1);
  if (fix.bucketLamp) {
    const l = fix.bucketLamp;
    x.fillStyle = C.steel;
    x.fillRect(l.x, y + 4, 1, 3);
    sprite(x, LANTERN, l.x - 2, l.y - 2, false, LANTERN_KEY);
  }
}

// The rails the lift runs in, the height of its travel, braced to nothing but themselves.
function paintLiftBack(x, lf) {
  if (!lf) return;
  const x0 = lf.x * TILE;
  const x1 = (lf.x + lf.w) * TILE;
  const top = lf.y * TILE - lf.travel - TILE * 2;
  const bottom = (lf.y + 1) * TILE;
  for (const px of [x0 + 1, x1 - 4]) {
    x.fillStyle = C.slate;
    x.fillRect(px, top, 3, bottom - top);
    x.fillStyle = C.steel;
    x.fillRect(px + 1, top, 1, bottom - top);
    for (let y = top + 4; y < bottom; y += 16) {
      x.fillStyle = C.silver;
      x.fillRect(px, y, 3, 1);
      x.fillStyle = C.deep;
      x.fillRect(px, y + 1, 3, 1);
    }
  }
  // Height marks between the rails, so the lift's climb is seen.
  for (let y = lf.y * TILE - TILE; y > top; y -= TILE * 2) {
    x.fillStyle = (lf.y * TILE - y) % (TILE * 8) === 0 ? C.yellow : C.slate;
    x.fillRect(x0 + 6, y, 3, 1);
  }
}

// The waterwheel's stand: two legs from its axle down to whatever is under it.
function paintWheelBack(x, wl, at) {
  if (!wl) return;
  let ty = Math.floor(wl.cy / TILE) + 1;
  while (ty < H && at(Math.floor(wl.cx / TILE), ty) === EMPTY) ty++;
  const floor = ty * TILE;
  for (const side of [-1, 1]) {
    const fx = wl.cx + side * (wl.r - 6);
    line(x, wl.cx, wl.cy, fx, floor, C.slate, 2);
    line(x, wl.cx + side, wl.cy, fx + side, floor, C.steel, 1);
    x.fillStyle = C.slate;
    x.fillRect(fx - 3, floor - 2, 8, 2);
  }
  x.fillStyle = C.slate;
  x.fillRect(wl.cx - (wl.r - 9), Math.round((wl.cy + floor) / 2), (wl.r - 9) * 2, 2);
}

// The pipe from the well to the lift's piston: the well's level is what the lift runs on.
function paintWellBack(x, wl, lf) {
  if (!wl || !lf) return;
  const x0 = (wl.x + wl.w + 1) * TILE;
  const x1 = lf.x * TILE + 4;
  const y = lf.y * TILE - 5;
  x.fillStyle = C.slate;
  x.fillRect(x0, y, x1 - x0, 5);
  x.fillStyle = C.steel;
  x.fillRect(x0, y + 1, x1 - x0, 1);
  x.fillStyle = C.deep;
  x.fillRect(x0, y + 4, x1 - x0, 1);
  for (let px = x0 + 6; px < x1 - 2; px += 14) {
    x.fillStyle = C.steel;
    x.fillRect(px, y - 1, 2, 7);
    x.fillStyle = C.silver;
    x.fillRect(px, y - 1, 1, 1);
  }
}

// A depth staff in the pit, painted on its back wall, to show the flood rising.
function paintPitBack(x, pit) {
  if (!pit) return;
  const px = pit.x * TILE + 4;
  const top = pit.y * TILE;
  const bottom = (pit.y + pit.h) * TILE;
  x.fillStyle = C.slate;
  x.fillRect(px, top, 3, bottom - top);
  for (let y = bottom - 4; y >= top; y -= 4) {
    const big = (bottom - y) % 16 === 0;
    x.fillStyle = y < top + 10 ? C.red : big ? C.white : C.silver;
    x.fillRect(px, y, big ? 5 : 3, 1);
  }
}

// The housing over the side of the wheel the water does not fall on, and the cap on its axle.
function paintWheelFront(x, wl, plugs) {
  if (!wl) return;
  const into = plugs.find((pl) => Math.abs((pl.x + pl.w / 2) * TILE - wl.cx) < wl.r * 2);
  const side = into && (into.x + into.w / 2) * TILE > wl.cx ? -1 : 1;
  const r = wl.r + 6;
  for (let i = 0; i <= 40; i++) {
    const a = -Math.PI / 2 + (i / 40) * (Math.PI * 0.42);
    const px = Math.round(wl.cx + side * Math.cos(a) * r);
    const py = Math.round(wl.cy + Math.sin(a) * r);
    x.fillStyle = C.slate;
    x.fillRect(px - (side < 0 ? 1 : 0), py, 2, 3);
    x.fillStyle = C.silver;
    x.fillRect(px, py, 1, 1);
  }
  x.fillStyle = C.slate;
  x.fillRect(wl.cx - 3, wl.cy - 3, 7, 7);
  x.fillStyle = C.steel;
  x.fillRect(wl.cx - 2, wl.cy - 2, 5, 5);
  x.fillStyle = C.silver;
  x.fillRect(wl.cx - 1, wl.cy - 1, 2, 2);
}

// The waterwheel turned through an eighth of a turn, a frame at a time: its eight spokes and
// paddles look the same every eighth, so this is every way it can look.
function paintWheelFrames(wl) {
  const R = wl.r + 4;
  const S = R * 2 + 1;
  const n = DRAW.wheelFrames;
  const atlas = canvasOf(S * n, S);
  const x = atlas.getContext('2d');
  for (let f = 0; f < n; f++) {
    const ox = f * S + R;
    const oy = R;
    const dot = (px, py, c) => {
      x.fillStyle = c;
      x.fillRect(Math.round(ox + px), Math.round(oy + py), 1, 1);
    };
    const turn = (f / n) * (Math.PI / 4);
    for (let i = 0; i < 220; i++) {
      const a = (i / 220) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      dot(c * wl.r, s * wl.r, C.steel);
      dot(c * (wl.r - 1), s * (wl.r - 1), s < -0.3 ? C.silver : C.steel);
      dot(c * (wl.r - 5), s * (wl.r - 5), C.red);
      dot(c * 6, s * 6, C.red);
    }
    for (let k = 0; k < 8; k++) {
      const a = turn + (k * Math.PI) / 4;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      for (let d = 4; d < wl.r - 1; d++) {
        dot(ca * d, sa * d, C.orange);
        dot(ca * d - sa, sa * d + ca, C.red);
      }
      // A paddle at the spoke's end, standing proud of the rim.
      for (let d = wl.r - 5; d <= wl.r + 3; d++) {
        for (let w = -1; w <= 1; w++) dot(ca * d - sa * w, sa * d + ca * w, w === 1 ? C.red : d > wl.r ? C.yellow : C.orange);
      }
    }
    x.fillStyle = C.steel;
    x.fillRect(ox - 4, oy - 4, 9, 9);
    x.fillStyle = C.slate;
    x.fillRect(ox - 4, oy + 4, 9, 1);
    x.fillRect(ox + 4, oy - 4, 1, 9);
  }
  return { atlas, R, S, n };
}

// Chains hanging from the roof where there is room under it to sway, away from the machines.
function findChains(level, at) {
  const keep = [];
  const boxes = [...level.tanks, level.bucket, level.well, level.pit, level.gate, level.door].filter(Boolean).map((b) => ({ x: b.x - 3, y: b.y - 6, w: b.w + 6, h: (b.h ?? 1) + 12 }));
  if (level.lift) boxes.push({ x: level.lift.x - 2, y: 0, w: level.lift.w + 4, h: H });
  if (level.wheel) boxes.push({ x: Math.floor(level.wheel.cx / TILE) - 6, y: Math.floor(level.wheel.cy / TILE) - 8, w: 12, h: 16 });
  for (const p of level.plugs) boxes.push({ x: p.x - 3, y: p.y, w: p.w + 6, h: H });
  const clear = (tx, ty) => !boxes.some((b) => tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.h);
  let lastX = -99;
  for (let tx = 2; tx < W - 2; tx++) {
    for (let ty = 1; ty < H - 10; ty++) {
      if (at(tx, ty) !== ROCK || at(tx, ty + 1) !== EMPTY) continue;
      let room = 0;
      while (room < 12 && at(tx, ty + 1 + room) === EMPTY) room++;
      const h = hash(tx * 3, ty * 5);
      if (room < 9 || h % 13 !== 0 || tx - lastX < 9 || !clear(tx, ty)) continue;
      keep.push({ x: tx * TILE + 3 + (h % 3), y: (ty + 1) * TILE, len: 16 + ((h * 7) % 28), phase: h * 0.37 });
      lastX = tx;
    }
  }
  return keep;
}

// What is on screen this frame, in level pixels, for anything to ask before it draws.
const view = { x: 0, y: 0, w: 0, h: 0 };
const seen = (x, y, w, h) => x < view.x + view.w && x + w > view.x && y < view.y + view.h && y + h > view.y;

// The drawing's memory: a landing, from the speed the player came down at, and the well's
// float, eased towards the reading. Moved on only when the game's clock is, and wiped when
// the clock goes back, as it does on a restart.
function remember(mem, g) {
  if (g.time === mem.time) return;
  const dt = mem.time < 0 || g.time < mem.time ? 0 : Math.min(0.1, g.time - mem.time);
  if (g.time < mem.time) Object.assign(mem, { ground: true, fall: 0, landAt: -9, land: 0, float: null });
  const p = g.player;
  if (!p.onGround) mem.fall = Math.max(mem.fall, p.vy);
  else {
    if (!mem.ground && mem.fall >= DRAW.squashFrom) {
      mem.landAt = g.time;
      mem.land = mem.fall >= DRAW.squashHard ? 2 : 1;
    }
    mem.fall = 0;
  }
  mem.ground = p.onGround;
  const charge = g.lift ? g.lift.charge : 0;
  mem.float = mem.float === null ? charge : mem.float + (charge - mem.float) * Math.min(1, DRAW.floatEase * dt);
  mem.time = g.time;
}

// Behind the liquid: the depths, the wall, and the moving parts that sit behind the water.
export function drawBack(ctx, art, g, cam) {
  const L = g.level;
  const cx = Math.round(cam.x);
  const cy = Math.round(cam.y);
  const vw = ctx.canvas.width;
  const vh = ctx.canvas.height;
  Object.assign(view, { x: cx, y: cy, w: vw, h: vh });
  remember(art.memory, g);

  if (vw > art.far.width || vh > art.far.height) {
    ctx.fillStyle = C.pitch;
    ctx.fillRect(0, 0, vw, vh);
  }
  ctx.drawImage(art.far, -Math.min(Math.round(cx * DRAW.far), art.far.width - vw), -Math.min(Math.round(cy * DRAW.far), art.far.height - vh));
  ctx.drawImage(art.mid, -Math.min(Math.round(cx * DRAW.mid), art.mid.width - vw), -Math.min(Math.round(cy * DRAW.mid), art.mid.height - vh));
  ctx.drawImage(art.backdrop, -cx, -cy);
  ctx.save();
  ctx.translate(-cx, -cy);

  for (const c of art.chains) drawChain(ctx, c, g.time);
  for (const m of art.fix.mushrooms) drawMushrooms(ctx, m, g.time);
  if (L.bucket) drawRig(ctx, L.bucket, L.gate, g.bucket, art.fix.beam);
  if (L.wheel && L.door) drawShaft(ctx, L.wheel, L.door, g.wheel);
  if (L.well && L.lift) drawFlow(ctx, L.well, L.lift, g.lift, g.time);
  for (const r of g.rafts) drawRaftFloats(ctx, r);

  ctx.restore();
}

// A chain hanging from the roof, swaying more the further down it is.
function drawChain(ctx, c, time) {
  if (!seen(c.x - 6, c.y, 12, c.len + 4)) return;
  const sway = Math.sin(time * 1.1 + c.phase) * 2.4;
  let x = c.x;
  for (let y = 0; y < c.len; y += 3) {
    x = c.x + Math.round(sway * (y / c.len) * (y / c.len));
    ctx.fillStyle = (y / 3) % 2 ? C.slate : C.steel;
    ctx.fillRect(x, c.y + y, 1, 2);
  }
  ctx.fillStyle = C.steel;
  ctx.fillRect(x - 1, c.y + c.len, 3, 1);
  ctx.fillRect(x + 1, c.y + c.len + 1, 1, 2);
  ctx.fillStyle = C.silver;
  ctx.fillRect(x, c.y + c.len + 2, 1, 1);
}

// A clump of glowing mushrooms, each cap breathing light in and out to its own time.
function drawMushrooms(ctx, m, time) {
  if (!seen(m.x - 8, m.y - 10, 16, 10)) return;
  const caps = [
    [-4, 4, 3],
    [0, 6, 5],
    [4, 3, 3],
  ];
  for (let i = 0; i < caps.length; i++) {
    if ((m.seed >> i) % 4 === 3) continue;
    const [dx, tall, wide] = caps[i];
    const x = m.x + dx;
    const glow = Math.sin(time * 1.3 + m.seed + i * 1.7) > 0.2;
    ctx.fillStyle = C.silver;
    ctx.fillRect(x, m.y - tall + 1, 1, tall - 1);
    const left = x - (wide >> 1);
    ctx.fillStyle = C.teal;
    ctx.fillRect(left, m.y - tall, wide, 1);
    ctx.fillStyle = glow ? C.cyan : C.sky;
    ctx.fillRect(left + (wide > 3 ? 1 : 0), m.y - tall - 1, wide - (wide > 3 ? 2 : 0), 1);
    if (wide > 3) ctx.fillRect(left, m.y - tall, wide, 1);
    ctx.fillStyle = glow ? C.white : C.cyan;
    ctx.fillRect(left + 1, m.y - tall - 1, 1, 1);
  }
}

// A rope, twisted: its strands catch the light every third pixel, and move as the rope does.
// Only the part of it on the screen is drawn.
function rope(ctx, x, from, to, run) {
  const y0 = Math.max(from, view.y);
  const y1 = Math.min(to, view.y + view.h);
  if (y1 <= y0 || x < view.x || x >= view.x + view.w) return;
  ctx.fillStyle = C.orange;
  ctx.fillRect(x, y0, 1, y1 - y0);
  ctx.fillStyle = C.yellow;
  const off = (((Math.round(run) - from) % 3) + 3) % 3;
  for (let y = from + off + Math.max(0, Math.ceil((y0 - from - off) / 3)) * 3; y < y1; y += 3) ctx.fillRect(x, y, 1, 1);
}
function ropeAcross(ctx, from, to, y, run) {
  const x0 = Math.max(from, view.x);
  const x1 = Math.min(to, view.x + view.w);
  if (x1 <= x0 || y < view.y || y >= view.y + view.h) return;
  ctx.fillStyle = C.orange;
  ctx.fillRect(x0, y, x1 - x0, 1);
  ctx.fillStyle = C.yellow;
  const off = (((Math.round(run) - from) % 3) + 3) % 3;
  for (let x = from + off + Math.max(0, Math.ceil((x0 - from - off) / 3)) * 3; x < x1; x += 3) ctx.fillRect(x, y, 1, 1);
}
// A pulley, its spokes turned by how far its rope has run.
function pulley(ctx, x, y, run) {
  ctx.fillStyle = C.slate;
  ctx.fillRect(x - 3, y - 2, 7, 5);
  ctx.fillRect(x - 2, y - 3, 5, 7);
  ctx.fillStyle = C.steel;
  if (((Math.round(run / 2) % 2) + 2) % 2) {
    ctx.fillRect(x - 2, y, 5, 1);
    ctx.fillRect(x, y - 2, 1, 5);
  } else {
    ctx.fillRect(x - 1, y - 1, 1, 1);
    ctx.fillRect(x + 1, y + 1, 1, 1);
    ctx.fillRect(x + 1, y - 1, 1, 1);
    ctx.fillRect(x - 1, y + 1, 1, 1);
  }
  ctx.fillStyle = C.silver;
  ctx.fillRect(x, y, 1, 1);
}

// The ropes that hang the bucket from its beam and run over to the gate: as the bucket sinks,
// its ropes pay out, the pulleys turn, and the gate's rope is hauled up.
function drawRig(ctx, b, gate, state, beam) {
  if (beam === null) return;
  const x0 = b.x * TILE + 4;
  const x1 = (b.x + b.w) * TILE - 5;
  const top = b.y * TILE + snap(state.dy);
  const gx = gate ? gate.x * TILE - 2 : x1 + 16;
  const low = Math.max(top, gate ? gate.y * TILE : top);
  if (!seen(x0 - 4, beam - 4, gx - x0 + 8, low - beam + 8)) return;
  const run = state.dy;
  const py = beam + 2;
  rope(ctx, x0, py + 3, top, -run);
  rope(ctx, x1, py + 3, top, -run);
  ropeAcross(ctx, x0 + 3, x1 - 2, py - 3, run);
  ropeAcross(ctx, x1 + 3, gx - 2, py - 3, run);
  if (gate) rope(ctx, gx, py + 3, gate.y * TILE - 5, run);
  for (const px of [x0, x1, gx]) if (seen(px - 3, py - 3, 7, 7)) pulley(ctx, px, py, run);
}

// The shaft from the waterwheel's axle to the door it winds open, turning as the wheel does.
function drawShaft(ctx, wl, door, state) {
  const x0 = wl.cx + 5;
  const x1 = door.x * TILE - 4;
  const y = wl.cy - 1;
  if (x1 <= x0 || !seen(x0, y - 4, x1 - x0 + 8, 8)) return;
  ctx.fillStyle = C.slate;
  ctx.fillRect(x0, y, x1 - x0, 3);
  ctx.fillStyle = C.steel;
  ctx.fillRect(x0, y, x1 - x0, 1);
  const off = Math.floor(fract(-state.angle / (Math.PI / 2)) * 6);
  ctx.fillStyle = C.silver;
  for (let x = x0 + off; x < x1; x += 6) if (x + 2 > view.x && x < view.x + view.w) ctx.fillRect(x, y + 1, 2, 1);
  // The gearbox where it meets the door.
  if (!seen(x1 - 1, y - 4, 5, 11)) return;
  ctx.fillStyle = C.slate;
  ctx.fillRect(x1 - 1, y - 4, 5, 11);
  ctx.fillStyle = C.steel;
  ctx.fillRect(x1, y - 3, 3, 9);
  ctx.fillStyle = C.yellow;
  ctx.fillRect(x1 + 1, y + 1 + (Math.floor(fract(state.angle / Math.PI) * 4) % 3) - 1, 1, 1);
}

// Light runs along the well's pipe towards the lift once there is water in the well to send.
function drawFlow(ctx, wl, lf, state, time) {
  if (!(state.charge > 0)) return;
  const x0 = (wl.x + wl.w + 1) * TILE;
  const x1 = lf.x * TILE + 4;
  const y = lf.y * TILE - 4;
  if (!seen(x0, y - 2, x1 - x0, 6)) return;
  ctx.fillStyle = state.charge >= 1 ? C.cyan : C.sky;
  const off = Math.floor(fract(time * 0.8) * 12);
  for (let x = x0 + off; x < x1 - 2; x += 12) ctx.fillRect(x, y + 1, 3, 1);
}

// Under a raft, the floats it rides on: behind the water, so they are seen through it, under.
function drawRaftFloats(ctx, r) {
  const x = Math.round(r.x);
  const y = snap(r.y);
  const w = Math.round(r.w);
  const h = Math.max(4, Math.round(r.h));
  if (!seen(x, y, w, h + 4)) return;
  const fw = Math.min(12, Math.max(4, Math.floor(w / 3)));
  const places = w >= fw * 2 + 4 ? [x + 1, x + w - fw - 1] : [x + Math.floor((w - fw) / 2)];
  for (const fx of places) {
    ctx.fillStyle = C.steel;
    ctx.fillRect(fx, y + 3, fw, h - 2);
    ctx.fillStyle = C.silver;
    ctx.fillRect(fx + 1, y + 3, fw - 2, 1);
    ctx.fillStyle = C.slate;
    ctx.fillRect(fx, y + h, fw, 1);
    ctx.fillStyle = C.red;
    ctx.fillRect(fx + 2, y + 3, 1, h - 2);
    ctx.fillRect(fx + fw - 3, y + 3, 1, h - 2);
  }
}

// In front of the liquid: the level, everything that moves, and the player.
export function drawFront(ctx, art, g, cam) {
  const L = g.level;
  const cx = Math.round(cam.x);
  const cy = Math.round(cam.y);
  const vw = ctx.canvas.width;
  const vh = ctx.canvas.height;
  Object.assign(view, { x: cx, y: cy, w: vw, h: vh });
  remember(art.memory, g);
  ctx.clearRect(0, 0, vw, vh);
  ctx.save();
  ctx.translate(-cx, -cy);

  // The wheel sits behind the tiles so its lower edge tucks into the grate.
  if (L.wheel && art.wheel) drawWheel(ctx, art.wheel, L.wheel, g.wheel);
  ctx.drawImage(art.tiles, 0, 0);

  L.plugs.forEach((pl, i) => drawPlug(ctx, pl, g.valves[i], i, g.time));
  L.tanks.forEach((t, i) => drawGauge(ctx, t, g.valves[i]));

  for (const s of g.blooms.list) drawSprout(ctx, s, g.time);
  for (const gem of g.gems.list) if (!gem.taken) (gem.gold ? drawGold : drawGem)(ctx, gem, g.time);
  for (const f of art.flaps) drawFlap(ctx, f, g.player);

  if (L.gate) drawBars(ctx, L.gate, g.gate.open);
  if (L.door) drawBars(ctx, L.door, g.door.open);
  if (L.bucket) drawBucket(ctx, L.bucket, g.bucket);
  if (L.well) drawFloat(ctx, L.well, g.lift, art.memory.float ?? 0);
  if (L.lift) drawLift(ctx, L.lift, g.lift, g.time);
  g.valves.forEach((v, i) => drawValve(ctx, v, i, g.time));
  for (const r of g.rafts) drawRaft(ctx, r);
  drawExit(ctx, L.exit, g.time);

  drawPlayer(ctx, g.player, g.time, art.memory);
  ctx.restore();
}

function drawWheel(ctx, frames, wl, state) {
  const { atlas, R, S, n } = frames;
  if (!seen(wl.cx - R, wl.cy - R, S, S)) return;
  // The water falls on the side away from the housing and carries it down, so the wheel is drawn
  // turning that way: the game's angle, read backwards.
  const f = Math.floor(fract(-state.angle / (Math.PI / 4)) * n) % n;
  ctx.drawImage(atlas, f * S, 0, S, S, wl.cx - R, wl.cy - R, S, S);
}

// A plug, bolted into the floor of its tank, and while it holds, a drip from the mouth below
// every so often: a promise of what is behind it.
function drawPlug(ctx, pl, v, i, time) {
  const x = pl.x * TILE;
  const y = pl.y * TILE;
  const w = pl.w * TILE;
  if (v && v.open) return;
  if (!seen(x - 4, y, w + 8, TILE + 36)) return;
  if (seen(x, y, w, TILE)) {
    ctx.fillStyle = C.silver;
    ctx.fillRect(x, y, w, TILE);
    ctx.fillStyle = C.red;
    ctx.fillRect(x, y + 3, w, 2);
    ctx.fillStyle = C.steel;
    ctx.fillRect(x, y + 7, w, 1);
    ctx.fillRect(x + 1, y + 1, 1, 1);
    ctx.fillRect(x + w - 2, y + 1, 1, 1);
  }
  const cycle = fract(time / 2.3 + i * 0.37);
  const dx = x + Math.floor(w / 2) - 1 + (i % 2);
  if (cycle < 0.45) {
    // A bead swelling at the lip.
    ctx.fillStyle = C.sky;
    ctx.fillRect(dx, y + TILE, 1, cycle < 0.25 ? 1 : 2);
  } else if (cycle < 0.75) {
    const t = (cycle - 0.45) / 0.3;
    ctx.fillStyle = C.sky;
    ctx.fillRect(dx, y + TILE + 2 + Math.round(t * t * 30), 1, 2);
    ctx.fillStyle = C.cyan;
    ctx.fillRect(dx, y + TILE + 2 + Math.round(t * t * 30), 1, 1);
  }
}

// A dial on a tank's wall. The game does not know how full a tank is, only whether its valve
// has let it go, so that is what the needle says: up while it holds, swung over as it empties.
function drawGauge(ctx, t, v) {
  const x = (t.x + t.w) * TILE + 1;
  const y = t.y * TILE + 2;
  if (!v || !seen(x - 1, y - 1, 8, 8)) return;
  ctx.fillStyle = C.slate;
  ctx.fillRect(x, y + 1, 7, 5);
  ctx.fillRect(x + 1, y, 5, 7);
  ctx.fillStyle = C.white;
  ctx.fillRect(x + 1, y + 1, 5, 5);
  const s = v.open ? v.spin : 0;
  ctx.fillStyle = s >= 1 ? C.red : C.green;
  if (s < 0.34) ctx.fillRect(x + 3, y + 1, 1, 3);
  else if (s < 0.67) {
    ctx.fillRect(x + 4, y + 2, 1, 1);
    ctx.fillRect(x + 3, y + 3, 2, 1);
  } else ctx.fillRect(x + 3, y + 3, 3, 1);
  ctx.fillStyle = C.night;
  ctx.fillRect(x + 3, y + 3, 1, 1);
}

// A portcullis: bars and cross-bars that keep their place on it as it rises, teeth at its foot.
function drawBars(ctx, r, open) {
  const h = snap(r.h * TILE * (1 - open));
  if (h <= 0) return;
  const x = r.x * TILE;
  const y = r.y * TILE;
  const w = r.w * TILE;
  if (!seen(x, y, w, h)) return;
  ctx.fillStyle = C.slate;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = C.silver;
  for (let i = 1; i < w; i += 4) ctx.fillRect(x + i, y, 2, h - 1);
  ctx.fillStyle = C.white;
  for (let i = 1; i < w; i += 4) ctx.fillRect(x + i, y, 1, h - 1);
  const foot = y + h;
  for (let j = foot - 6; j >= y; j -= 10) {
    ctx.fillStyle = C.steel;
    ctx.fillRect(x, j, w, 2);
    ctx.fillStyle = C.silver;
    ctx.fillRect(x, j, w, 1);
  }
  ctx.fillStyle = C.slate;
  for (let i = 0; i < w; i += 4) ctx.fillRect(x + i, foot - 1, 1, 1);
}

// The bucket: staves of wood bound with iron, and on its side a glass that fills as it does.
function drawBucket(ctx, b, state) {
  const bx = b.x * TILE;
  const by = b.y * TILE + snap(state.dy);
  const w = b.w * TILE;
  const h = b.h * TILE;
  if (!seen(bx, by, w, h)) return;
  // The two walls, each two staves, and the floor, two planks: red wood, each plank lit along
  // one edge and parted from the next by a dark seam, with a knot here and there.
  for (const sx of [bx, bx + w - TILE]) {
    ctx.fillStyle = C.red;
    ctx.fillRect(sx, by, TILE, h - TILE);
    ctx.fillStyle = C.orange;
    ctx.fillRect(sx, by, 1, h - TILE);
    ctx.fillRect(sx + 4, by, 1, h - TILE);
    ctx.fillStyle = C.plum;
    ctx.fillRect(sx + 3, by, 1, h - TILE);
    ctx.fillRect(sx + 7, by, 1, h - TILE);
    ctx.fillRect(sx + 2, by + 21, 1, 2);
    ctx.fillRect(sx + 5, by + 37, 1, 2);
  }
  ctx.fillStyle = C.red;
  ctx.fillRect(bx, by + h - TILE, w, TILE);
  ctx.fillStyle = C.orange;
  ctx.fillRect(bx + TILE, by + h - TILE, w - TILE * 2, 1);
  ctx.fillRect(bx, by + h - 4, w, 1);
  ctx.fillStyle = C.plum;
  ctx.fillRect(bx, by + h - 5, w, 1);
  ctx.fillRect(bx, by + h - 1, w, 1);
  for (let px = bx + 19; px < bx + w - 8; px += 22) ctx.fillRect(px, by + h - 7, 2, 1);
  // Iron hoops round it, riveted, standing a pixel proud of the wood.
  for (const hy of [by + 5, by + h - 16]) {
    for (const sx of [bx - 1, bx + w - TILE]) {
      ctx.fillStyle = C.slate;
      ctx.fillRect(sx, hy, TILE + 1, 3);
      ctx.fillStyle = C.silver;
      ctx.fillRect(sx, hy, TILE + 1, 1);
      ctx.fillStyle = C.white;
      ctx.fillRect(sx + 4, hy + 1, 1, 1);
    }
  }
  ctx.fillStyle = C.slate;
  ctx.fillRect(bx - 1, by + h - 3, w + 2, 2);
  ctx.fillStyle = C.silver;
  ctx.fillRect(bx - 1, by + h - 3, w + 2, 1);
  // The rims, and the rope's eye on each.
  ctx.fillStyle = C.orange;
  ctx.fillRect(bx, by, TILE, 1);
  ctx.fillRect(bx + w - TILE, by, TILE, 1);
  ctx.fillStyle = C.yellow;
  ctx.fillRect(bx + 3, by - 2, 3, 2);
  ctx.fillRect(bx + w - 6, by - 2, 3, 2);
  // The sight glass.
  const room = h - TILE * 2 - 2;
  const mark = Math.round(room * state.fill);
  ctx.fillStyle = C.slate;
  ctx.fillRect(bx + 4, by + TILE - 1, 4, room + 2);
  ctx.fillStyle = C.night;
  ctx.fillRect(bx + 5, by + TILE, 2, room);
  if (mark > 0) {
    ctx.fillStyle = state.full ? C.lime : C.sky;
    ctx.fillRect(bx + 5, by + TILE + room - mark, 2, mark);
  }
}

// The well's float rides its water, with a flag on a mast that turns green when the well is full.
function drawFloat(ctx, wl, lift, level) {
  const inside = wl.w * TILE;
  const bottom = (wl.y + wl.h) * TILE;
  const span = wl.h * TILE - 14;
  const y = bottom - 6 - snap(Math.max(0, Math.min(1, level)) * span);
  const x = wl.x * TILE + Math.floor(inside / 2) - 5;
  if (!seen(x, y - 12, 12, 20)) return;
  ctx.fillStyle = C.silver;
  ctx.fillRect(x + 5, y - 9, 1, 9);
  ctx.fillStyle = lift.charge >= 1 ? C.lime : lift.charge > 0 ? C.yellow : C.red;
  ctx.fillRect(x + 6, y - 9, 3, 2);
  ctx.fillStyle = C.red;
  ctx.fillRect(x + 1, y, 9, 2);
  ctx.fillStyle = C.white;
  ctx.fillRect(x, y + 2, 11, 2);
  ctx.fillStyle = C.red;
  ctx.fillRect(x + 1, y + 4, 9, 2);
  ctx.fillStyle = C.orange;
  ctx.fillRect(x + 2, y, 3, 1);
}

// The lift: a deck with a hazard-striped skirt and shoes on its rails, a lamp that is lit once
// the well can send it to the top, and under it a piston that telescopes out as it rises.
function drawLift(ctx, lf, state, time) {
  const lx = lf.x * TILE;
  const ly = lf.y * TILE - snap(state.rise);
  const w = lf.w * TILE;
  const base = (lf.y + 1) * TILE;
  if (!seen(lx - 2, ly - 2, w + 4, base - ly + 4)) return;
  const reach = base - ly - TILE;
  if (reach > 0) {
    const mid = lx + w / 2;
    const stages = [
      [8, C.slate],
      [6, C.steel],
      [4, C.silver],
    ];
    const each = Math.ceil(reach / 3);
    stages.forEach(([sw, colour], i) => {
      const y1 = base - each * i;
      const y0 = Math.max(ly + TILE, y1 - each - 2);
      if (y1 <= y0) return;
      ctx.fillStyle = colour;
      ctx.fillRect(mid - sw / 2, y0, sw, y1 - y0);
      ctx.fillStyle = C.white;
      ctx.fillRect(mid - sw / 2 + 1, y0, 1, y1 - y0);
      ctx.fillStyle = C.deep;
      ctx.fillRect(mid - sw / 2, y1 - 1, sw, 1);
    });
  }
  ctx.fillStyle = C.silver;
  ctx.fillRect(lx, ly, w, 1);
  ctx.fillStyle = C.steel;
  ctx.fillRect(lx, ly + 1, w, 1);
  ctx.fillStyle = C.yellow;
  ctx.fillRect(lx, ly + 2, w, 4);
  ctx.fillStyle = C.night;
  for (let i = 0; i < w + 4; i += 6) {
    for (let r = 0; r < 4; r++) {
      const sx = lx + i + r - 4;
      const a = Math.max(lx, sx);
      const b = Math.min(lx + w, sx + 3);
      if (b > a) ctx.fillRect(a, ly + 2 + r, b - a, 1);
    }
  }
  ctx.fillStyle = C.steel;
  ctx.fillRect(lx, ly + 6, w, 1);
  ctx.fillStyle = C.slate;
  ctx.fillRect(lx, ly + 7, w, 1);
  // Shoes on the rails.
  for (const sx of [lx, lx + w - 5]) {
    ctx.fillStyle = C.slate;
    ctx.fillRect(sx, ly - 2, 5, 11);
    ctx.fillStyle = C.silver;
    ctx.fillRect(sx + 1, ly - 2, 3, 1);
    ctx.fillRect(sx + 2, ly + 3, 1, 1);
  }
  // The lamp, which blinks while the lift waits for water.
  const lit = state.charge >= 1 || Math.floor(time * 2) % 2 === 0;
  ctx.fillStyle = C.slate;
  ctx.fillRect(lx + w / 2 - 3, ly + 1, 6, 6);
  ctx.fillStyle = state.charge >= 1 ? C.lime : state.charge > 0 ? C.yellow : lit ? C.red : C.plum;
  ctx.fillRect(lx + w / 2 - 2, ly + 2, 4, 4);
  ctx.fillStyle = C.white;
  ctx.fillRect(lx + w / 2 - 1, ly + 3, 1, 1);
}

function drawValve(ctx, v, i, time) {
  if (!seen(v.x, v.y - TILE, v.w, v.h + TILE)) return;
  const turning = v.open && v.spin < 1;
  const frame = turning ? Math.floor(v.spin * 8) % 2 : 0;
  const blink = !v.open && Math.floor(time * 2.5 + i) % 2 === 0;
  ctx.fillStyle = C.steel;
  ctx.fillRect(v.x + 7, v.y - TILE, 2, TILE + 2);
  ctx.fillStyle = C.silver;
  ctx.fillRect(v.x + 7, v.y - TILE, 1, TILE + 2);
  sprite(ctx, VALVE[frame], v.x + 2, v.y + 2, false, v.open ? C.lime : blink ? C.orange : C.red);
  ctx.fillStyle = C.slate;
  ctx.fillRect(v.x + 6, v.y + 6, 4, 4);
  ctx.fillStyle = C.white;
  ctx.fillRect(v.x + 7, v.y + 7, 2, 2);
}

// A raft of planks, lashed with rope, riding the water on its floats.
function drawRaft(ctx, r) {
  const x = Math.round(r.x);
  const y = snap(r.y);
  const w = Math.round(r.w);
  if (w < 2 || !seen(x, y, w, 4)) return;
  ctx.fillStyle = C.orange;
  ctx.fillRect(x, y, w, 3);
  ctx.fillStyle = C.yellow;
  ctx.fillRect(x, y, w, 1);
  ctx.fillStyle = C.red;
  for (let px = x + 5; px < x + w - 1; px += 5) ctx.fillRect(px, y, 1, 3);
  ctx.fillStyle = C.plum;
  ctx.fillRect(x, y + 3, w, 1);
  ctx.fillStyle = C.yellow;
  for (const px of w > 8 ? [x + 2, x + w - 3] : [x + Math.floor(w / 2)]) ctx.fillRect(px, y - 1, 1, 5);
}

// A gem bobs, each a little out of step with the next, and now and then catches the light.
function drawGem(ctx, gem, time) {
  const x = Math.round(gem.x) - 3;
  const y = Math.round(gem.y) - 3 + Math.round(Math.sin(time * 3 + gem.x * 0.05) * 1.5);
  if (!seen(x - 2, y - 3, 11, 12)) return;
  sprite(ctx, GEM, x, y, false, GEM_KEY);
  const glint = Math.floor(time * 8 + gem.x) % 24;
  if (glint < 3) {
    ctx.fillStyle = C.white;
    ctx.fillRect(x + 1 + glint, y - 2 + glint, 1, 3);
    ctx.fillRect(x + glint, y - 1 + glint, 3, 1);
  }
}

// The golden gem bobs slower than a gem, glints more often, and has sparks going round it, so
// it reads as more than a gem from across the chamber before it is reached.
function drawGold(ctx, gem, time) {
  const r = DRAW.goldOrbit;
  const x = Math.round(gem.x) - 4;
  const y = Math.round(gem.y) - 4 + Math.round(Math.sin(time * 2 + gem.x * 0.05) * 1.5);
  if (!seen(x - r, y - r, 9 + r * 2, 9 + r * 2)) return;
  sprite(ctx, GOLD, x, y, false, GOLD_KEY);
  for (let i = 0; i < DRAW.goldSparks; i++) {
    const a = (time * DRAW.goldTurn + i / DRAW.goldSparks) * Math.PI * 2;
    ctx.fillStyle = i === 0 ? C.white : C.yellow;
    ctx.fillRect(x + 4 + Math.round(Math.cos(a) * r), y + 4 + Math.round(Math.sin(a) * r * 0.7), 1, 1);
  }
  const glint = Math.floor(time * 8 + gem.x) % 12;
  if (glint < 3) {
    ctx.fillStyle = C.white;
    ctx.fillRect(x + 2 + glint, y - 1 + glint, 1, 3);
    ctx.fillRect(x + 1 + glint, y + glint, 3, 1);
  }
}

// Each run of flap tiles, from the level's tiles: its top-left corner and its height, in pixels.
function findFlaps(at) {
  const out = [];
  for (let tx = 0; tx < W; tx++)
    for (let ty = 0; ty < H; ty++) {
      if (at(tx, ty) !== FLAP || at(tx, ty - 1) === FLAP) continue;
      let h = 0;
      while (at(tx, ty + h) === FLAP) h++;
      out.push({ x: tx * TILE, y: ty * TILE, h: h * TILE });
    }
  return out;
}

// A flap: a plate hung from a hinge at the top of its run, with a kick plate at its foot and an
// arrow on its face, so it reads as a door and not as a wall. While the player is going through
// it, it is drawn swung aside the way they are going: the game knows nothing of that, it is
// worked out from where the player is, so the flap is drawn from the tiles and the player alone.
function drawFlap(ctx, f, p) {
  const { x, y, h } = f;
  if (!seen(x - h, y, TILE + h * 2, h)) return;
  ctx.fillStyle = C.slate;
  ctx.fillRect(x, y, TILE, 2);
  ctx.fillStyle = C.silver;
  ctx.fillRect(x, y, TILE, 1);
  ctx.fillStyle = C.steel;
  ctx.fillRect(x + 2, y + 1, 4, 3);
  ctx.fillStyle = C.white;
  ctx.fillRect(x + 3, y + 2, 2, 1);
  const cx = x + TILE / 2;
  const pcx = p.x + T.playerW / 2;
  const through = p.x < x + TILE + 2 && p.x + T.playerW > x - 2 && p.y < y + h && p.y + T.playerH > y;
  if (through) {
    // Swung up and away from the player, a stepped plate from the hinge.
    const d = p.vx > 0 ? 1 : p.vx < 0 ? -1 : pcx < cx ? 1 : -1;
    for (let i = 0; i < h - 4; i += 2) {
      const px = cx - 1 + d * Math.round(i * 0.8);
      const py = y + 4 + Math.round(i * 0.6);
      ctx.fillStyle = C.steel;
      ctx.fillRect(px, py, 3, 2);
      ctx.fillStyle = C.silver;
      ctx.fillRect(px, py, 3, 1);
    }
    ctx.fillStyle = C.yellow;
    ctx.fillRect(cx - 1 + d * Math.round((h - 6) * 0.8), y + 4 + Math.round((h - 6) * 0.6), 3, 1);
    return;
  }
  // Hanging shut: a plate brighter than the glass over it, with a lit edge and a shadowed one,
  // slats, and a gap under it where it swings.
  const top = y + 4;
  const foot = y + h - 2;
  ctx.fillStyle = C.silver;
  ctx.fillRect(x + 1, top, 6, foot - top);
  ctx.fillStyle = C.white;
  ctx.fillRect(x + 1, top, 1, foot - top);
  ctx.fillStyle = C.steel;
  ctx.fillRect(x + 6, top, 1, foot - top);
  for (let sy = top + 2; sy < foot - 2; sy += 4) ctx.fillRect(x + 2, sy, 4, 1);
  // Two arrows point the way in, and the kick plate at the foot is warm like them.
  const mid = top + Math.floor((foot - top) / 2) - 3;
  ctx.fillStyle = C.orange;
  for (const ax of [x + 2, x + 4]) {
    ctx.fillRect(ax + 1, mid, 1, 1);
    ctx.fillRect(ax, mid + 1, 1, 1);
    ctx.fillRect(ax + 1, mid + 2, 1, 1);
  }
  ctx.fillStyle = C.orange;
  ctx.fillRect(x + 1, foot - 2, 6, 2);
  ctx.fillStyle = C.yellow;
  ctx.fillRect(x + 1, foot - 2, 6, 1);
}

// A sprout stands taller the more it has drunk, so water thrown at it is seen to count. Until
// it flowers a drop hangs over it, which is all the asking it does.
function drawSprout(ctx, s, time) {
  const foot = Math.round(s.y + T.sproutH / 2);
  const x = Math.round(s.x) - 4;
  if (!seen(x - 2, foot - 24, 13, 26)) return;
  if (s.open) {
    const sway = Math.round(Math.sin(time * 2 + s.x * 0.1));
    sprite(ctx, STALK, x, foot - STALK.length, false, PLANT_KEY);
    sprite(ctx, FLOWER, x + sway, foot - STALK.length - FLOWER.length, false, PLANT_KEY);
    return;
  }
  const rows = SPROUT[s.water <= 0 ? 0 : s.water < 0.5 ? 1 : 2];
  sprite(ctx, rows, x, foot - rows.length, false, PLANT_KEY);
  if (Math.floor(time * 1.6 + s.x) % 3 !== 0) sprite(ctx, DROP, x + 3, foot - rows.length - 8 + (Math.floor(time * 3.2 + s.x) % 2), false, GEM_KEY);
}

function drawExit(ctx, e, time) {
  if (!seen(e.x, e.y - 10, e.w, e.h + 10)) return;
  ctx.fillStyle = C.green;
  ctx.fillRect(e.x, e.y, e.w, e.h);
  ctx.fillStyle = C.night;
  ctx.fillRect(e.x + 3, e.y + 3, e.w - 6, e.h - 3);
  ctx.fillStyle = C.lime;
  ctx.fillRect(e.x, e.y, e.w, 1);
  ctx.fillRect(e.x + 3 + ((Math.floor(time * 6) * 5) % (e.w - 7)), e.y + 6 + ((Math.floor(time * 6) * 11) % (e.h - 10)), 1, 1);
  drawText(ctx, 'EXIT', e.x + 5, e.y - 8, C.lime);
}

// How the player stands, worked out from the game's state and the drawing's memory alone.
function pose(p, time, mem) {
  const air = !p.onGround;
  const moving = Math.abs(p.vx) > 10;
  const out = { head: HEAD, hx: 0, hy: 0, body: BODY.idle, by: 0, legs: LEGS.stand, lx: 0, ly: 0, hand: false };
  // A blink every few seconds, never two alike in step.
  if (fract(time / DRAW.blinkEvery + 0.31) * DRAW.blinkEvery < DRAW.blinkFor) out.head = HEAD_BLINK;
  if (p.swimming) {
    const stroke = Math.floor(time * 4) % 2;
    out.body = stroke ? BODY.strokeA : BODY.strokeB;
    out.legs = LEGS.kick[stroke];
    const bob = Math.round(Math.sin(time * 4));
    out.hy = out.by = out.ly = bob;
    return out;
  }
  if (air) {
    // Leaning into a flight, and the legs trailing it.
    const lean = p.vx * p.facing > 40 ? 1 : 0;
    out.hx = lean;
    out.lx = -lean;
    if (p.thrusting) {
      out.body = BODY.fwd;
      out.legs = p.vy < -30 ? LEGS.rise : LEGS.hover;
    } else if (p.vy > 120) {
      out.body = BODY.up;
      out.legs = LEGS.fall;
      out.hand = true;
    } else if (p.vy > 20) {
      out.legs = LEGS.hover;
    } else {
      out.body = BODY.back;
      out.legs = LEGS.rise;
    }
    return out;
  }
  const since = time - mem.landAt;
  if (since >= 0 && since < DRAW.squash) {
    const s = mem.land;
    out.hy = out.by = s;
    out.legs = LEGS.squat;
    out.head = HEAD_BLINK;
    return out;
  }
  if (moving) {
    // Four frames to a stride, the body up a pixel as a leg passes under it, the arm against the leg.
    const f = Math.floor(p.walk) % 4;
    out.legs = LEGS.run[f];
    out.body = f === 0 ? BODY.back : f === 2 ? BODY.fwd : BODY.idle;
    out.hy = out.by = f % 2 ? -1 : 0;
    return out;
  }
  // Standing: breathing, the head dipping a pixel and back.
  if (fract(time / DRAW.breath) > 0.55) out.hy = 1;
  return out;
}

function drawPlayer(ctx, p, time, mem) {
  const x = Math.round(p.x);
  const y = Math.round(p.y);
  if (!seen(x - 4, y - 4, T.playerW + 8, T.playerH + 16)) return;
  const flip = p.facing < 0;
  const at = (dx) => (flip ? x - dx : x + dx);
  const o = pose(p, time, mem);
  if (p.thrusting) drawFlame(ctx, p, x, y + o.by, flip, time);
  // Legs stand on the same floor however many rows they have.
  sprite(ctx, o.legs, at(o.lx), y + T.playerH - o.legs.length + o.ly, flip, SPRITE_KEY);
  // A body lifted off its legs keeps its hips on them.
  if (o.by < 0) sprite(ctx, o.body.slice(-1), x, y + HEAD.length + o.body.length - 1, flip, SPRITE_KEY);
  sprite(ctx, o.body, x, y + HEAD.length + o.by, flip, SPRITE_KEY);
  sprite(ctx, o.head, at(o.hx), y + o.hy, flip, SPRITE_KEY);
  if (o.hand) {
    ctx.fillStyle = C.silver;
    ctx.fillRect(at(o.hx) + (flip ? 0 : 9), y + 3 + o.hy, 1, 2);
  }
  // The pack's lamp says how much fuel there is: green, then yellow, then a red that blinks.
  const lamp = p.fuel > 0.5 ? C.lime : p.fuel > 0.2 ? C.yellow : Math.floor(time * 6) % 2 ? C.red : C.plum;
  ctx.fillStyle = lamp;
  ctx.fillRect(flip ? x + 8 : x + 1, y + HEAD.length + 1 + o.by, 1, 1);
}

// The jet's flame: a white-hot root, a yellow body that flutters, an orange tip, trailing
// back from the way the player is flying.
function drawFlame(ctx, p, x, y, flip, time) {
  const fx = flip ? x + 8 : x;
  const len = 4 + (Math.floor(time * 30) % 3) + (p.vy < -60 ? 1 : 0);
  const trail = Math.abs(p.vx) > 40 ? -Math.sign(p.vx) : 0;
  const flick = Math.floor(time * 45) % 2;
  ctx.fillStyle = C.white;
  ctx.fillRect(fx, y + 10, 2, 1);
  ctx.fillStyle = C.yellow;
  ctx.fillRect(fx, y + 11, 2, len - 3);
  ctx.fillStyle = C.white;
  ctx.fillRect(fx + flick, y + 11, 1, 1);
  ctx.fillStyle = C.orange;
  ctx.fillRect(fx, y + 8 + len, 2, 1);
  ctx.fillRect(fx + (trail > 0 ? 1 : trail < 0 ? 0 : flick), y + 9 + len, 1, 1);
  ctx.fillStyle = C.red;
  ctx.fillRect(fx + (trail > 0 ? 1 : trail < 0 ? 0 : 1 - flick) + trail, y + 10 + len, 1, 1);
}
