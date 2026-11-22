// The picture, apart from the liquid: pixel art drawn by hand in code onto two 2D canvases,
// one behind the liquid and one in front. It only draws what the game says; no rule lives here.
//
// This file is the stage. It knows no kind of part: what is seen of each part is its picture,
// in `src/pictures/`, and the stage draws every part's picture in the level's order (by each
// picture's `depth` first). What the stage draws itself is what belongs to no part: the
// backdrop and its depth, the wall, the tiles, the chains, mushrooms and hatches that the tiles
// give it, and the player.
//
// What never moves is painted once by `createArt`, onto canvases the size of the level: the
// wall behind (masonry near the rock, open to the depths further out), and the tiles in front,
// with what each part paints of itself. Two layers of far-off machinery are painted too,
// smaller, and slid less than the level as the camera moves, so the cave has depth. What moves
// is drawn each frame, and only where the screen can see it, in whole pixels, with `fillRect`
// and `drawImage` and nothing dearer.
//
// Everything is drawn from the level's data and the game's state. The one memory the drawing
// keeps of its own is in the art (a landing, to squash the player, and whatever a picture keeps
// of its own, such as the well's float, eased), and it moves only when the game's clock does,
// so the same states draw the same picture.
import { TILE, CELL, ROCK, METAL, GLASS, GRATE, DRAINPIT, LIP, HATCH, EMPTY } from './level.js';
import { T } from './tuning.js';
import { C } from './palette.js';
import * as PICTURES from './pictures/index.js';
import { placeOf } from './pictures/place.js';
import { skyOf, sunny } from './places.js';
import { sprite, hash, fract, canvasOf, seen as onScreen, lend } from './pictures/common.js';
import { inked, paintInk, inkOf } from './ink.js';

// Kept here for whatever drew with them from here: the readouts draw the gems and the flower.
export { sprite } from './pictures/common.js';
export { GEM, GEM_KEY, GOLD, GOLD_KEY, GOLD_SMALL } from './pictures/gem.js';
export { FLOWER, PLANT_KEY } from './pictures/sprout.js';

// The drawing's knobs: the stage's here, and each picture's own, said in its file and lent to
// this object below, so the tuning panel finds them here as it always did.
export const DRAW = {
  // The dark rim cast on the wall round the rock: how deep under a ledge, and how wide beside it.
  rimUnder: 3,
  rimSide: 2,
  // The view the parallax layers are painted to cover, in game pixels.
  view: [480, 270],
  // How far each backdrop layer moves for a pixel of the camera: the far hall, then the pipes.
  far: 0.25,
  mid: 0.55,
  // The most rectangles one frame may draw, back and front together, effects apart. A phone's
  // 2D canvas fills a few thousand small rectangles a frame without trouble; this keeps the
  // drawing well under that, and tools/drawn.mjs holds every state to it. Raised from 700 with
  // level five, whose busiest frame swept over the level draws 904 (the cascade under the far
  // floor, every part worked and the pipes running); this is that and a tenth.
  rectsAFrame: 995,
  // A landing squashes the player for this long, by a pixel, or two from a fall this fast.
  squash: 0.14,
  squashFrom: 90,
  squashHard: 220,
  // The player blinks every so often, for a moment, and breathes while standing.
  blinkEvery: 3.3,
  blinkFor: 0.12,
  breath: 1.4,
};
lend(DRAW, PICTURES, 'picture');

// The player, facing right, with the jetpack on their back, in three parts drawn one over the
// other so the poses can be put together: a head, a body with its arms, and legs. They are the
// character the title's painting shows (art/title.webp), chosen by the user from a sheet on
// 2026-11-22 in place of a white suit and a visor: H is their hair and h the light on it, K their
// face and bare arms, F the goggles' frame and strap, B the lens, c its glint and N the eye in it,
// T the top and t its shade, M the leather of a glove, the belt and the harness, J the trousers
// and j the far leg, D a boot, O the pack's bands, V and S its steel, L its lamp. The top is a
// step lighter than the painting's, which was lost against the cave.
const SPRITE_KEY = { H: C.hair, h: C.rustDark, K: C.skin, F: C.night, B: C.sky, c: C.white, N: C.night, T: C.steel, t: C.slate, M: C.leather, J: C.silver, j: C.steel, D: C.leather, O: C.orange, V: C.silver, S: C.steel, L: C.lime };
const HEAD = ['...H.HHhH.', '..HHhHHHH.', '..FFFFcBF.', '..HKKFBNF.', '..HKKKKK..'];
const HEAD_BLINK = ['...H.HHhH.', '..HHhHHHH.', '..FFFFcBF.', '..HKKFBBF.', '..HKKKKK..'];
// The body's six rows, with the near arm: hanging, swung forward, swung back, reaching up, and
// two strokes of a paddle. Column nought and one are the pack.
const BODY = {
  idle: ['OO.TTTTT..', 'VLMTTTTT..', 'SVMTTTTKK.', 'SVtTTTTTM.', 'OO.MMMM...', '...JJJJ...'],
  fwd: ['OO.TTTTT..', 'VLMTTTTT..', 'SVMTTTTKKM', 'SVtTTTTT..', 'OO.MMMM...', '...JJJJ...'],
  back: ['OO.TTTTT..', 'VLMTTTTT..', 'SVMTTTTT..', 'SVMKTTTT..', 'OO.MMMM...', '...JJJJ...'],
  up: ['OO.TTTTTK.', 'VLMTTTTT..', 'SVMTTTTT..', 'SVtTTTTT..', 'OO.MMMM...', '...JJJJ...'],
  strokeA: ['OO.TTTTT.M', 'VLMTTTTTK.', 'SVMTTTTT..', 'SVtTTTTT..', 'OO.MMMM...', '...JJJJ...'],
  strokeB: ['OO.TTTTT..', 'VLMTTTTT..', 'SVMTTTTT..', 'SVtTTTTKKM', 'OO.MMMM...', '...JJJJ...'],
};
// Three rows of legs. The far leg is in steel, so a stride reads as two legs and not one.
const LEGS = {
  stand: ['...JJ.JJ..', '...JJ.JJ..', '...DD.DDD.'],
  run: [
    ['...jJJJJ..', '..jj...JJ.', '.DD.....DD'],
    ['...JJJj...', '...JJ.j...', '...DDDD...'],
    ['...JJJjj..', '..JJ...jj.', '.DD.....DD'],
    ['...jJJJ...', '...j.JJ...', '...DDDD...'],
  ],
  rise: ['...JJJJ...', '..JJJJ....', '..DDDD....'],
  hover: ['...JJ.JJ..', '..JJ..JJ..', '..DD..DD..'],
  fall: ['..JJ..JJ..', '.JJ....JJ.', '.DD....DD.'],
  kick: [
    ['...JJ.JJ..', '..JJ...JJ.', '.DD.....D.'],
    ['...JJJJ...', '...JJ.JJ..', '...DD..DD.'],
  ],
  squat: ['..JJJJJJ..', '.DDD..DDD.'],
};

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
function paintWall(x, size, at, held, sun) {
  // How far each open tile is from the rock, in tiles, up to a few.
  const far = 6;
  const dist = new Uint8Array(size.w * size.h).fill(far);
  const queue = [];
  for (let ty = 0; ty < size.h; ty++)
    for (let tx = 0; tx < size.w; tx++)
      if (at(tx, ty) === ROCK) {
        dist[ty * size.w + tx] = 0;
        queue.push(ty * size.w + tx);
      }
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q];
    const tx = i % size.w;
    const ty = (i - tx) / size.w;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const nx = tx + dx;
        const ny = ty + dy;
        if (nx < 0 || ny < 0 || nx >= size.w || ny >= size.h) continue;
        const j = ny * size.w + nx;
        if (dist[j] > dist[i] + 1) {
          dist[j] = dist[i] + 1;
          queue.push(j);
        }
      }
  }
  // Where a part's own back covers the wall, as each part's picture says.
  const inside = (px, py, boxes) => boxes.some((b) => px >= b.x && px < b.x + b.w && py >= b.y && py < b.y + b.h);
  for (let row = 0; row * 8 < size.pxH; row++) {
    for (let col = row % 2 ? -8 : 0; col < size.pxW; col += 16) {
      const cx = col + 8;
      const cy = row * 8 + 4;
      const tx = Math.min(size.w - 1, Math.max(0, Math.floor(cx / TILE)));
      const ty = Math.floor(cy / TILE);
      const d = dist[ty * size.w + tx];
      const h = hash(col + 1000, row);
      const reach = 2 + (h % 3 === 0 ? 1 : 0) + (h % 7 === 0 ? 1 : 0);
      if (d > reach || inside(cx, cy, held)) continue;
      // A brick at the worn edge is often missing, or half there.
      const edge = d === reach;
      if (edge && h % 2) continue;
      const bw = edge && h % 3 === 0 ? 8 : 15;
      // The bricks are a step under the rock in tone, and their lit edge is the rock's shadow
      // colour, not its face: the face is kept for what can be stood on. Where it is sunny they
      // are sandstone instead, and the sky shows through where they are worn away.
      const lit = sun(tx, ty);
      x.fillStyle = lit ? (h % 5 === 0 ? C.wallAlt : C.wallBrick) : h % 5 === 0 ? C.night : C.brick;
      x.fillRect(col, row * 8, bw, 7);
      x.fillStyle = lit ? C.wallLight : C.deep;
      if (h % 3 !== 1) x.fillRect(col, row * 8, bw, 1);
      x.fillStyle = lit ? C.wallMortar : C.pitch;
      x.fillRect(col, row * 8 + 6, bw, 1);
      // Now and then a crack.
      if (h % 11 === 0) {
        x.fillStyle = lit ? C.wallMortar : C.night;
        x.fillRect(col + 4, row * 8 + 1, 1, 2);
        x.fillRect(col + 5, row * 8 + 3, 1, 2);
        x.fillRect(col + 6, row * 8 + 4, 2, 1);
      }
    }
  }
}

// A dark rim on the wall round every face of rock, deeper under a ledge than beside it, so the
// edge of anything that can be stood on is cut out of whatever is behind it, lit or not. In the
// sun it is the shadow a ledge throws on sandstone, not the dark.
function paintRims(x, size, at, sun) {
  for (let ty = 0; ty < size.h; ty++)
    for (let tx = 0; tx < size.w; tx++) {
      if (at(tx, ty) !== ROCK) continue;
      x.fillStyle = sun(tx, ty) ? C.shade : C.pitch;
      const px = tx * TILE;
      const py = ty * TILE;
      if (at(tx, ty + 1) === EMPTY) x.fillRect(px - 1, py + TILE, TILE + 2, DRAW.rimUnder);
      if (at(tx - 1, ty) === EMPTY) x.fillRect(px - DRAW.rimSide, py, DRAW.rimSide, TILE);
      if (at(tx + 1, ty) === EMPTY) x.fillRect(px + TILE, py, DRAW.rimSide, TILE);
    }
}

// Where a level is open to the sky, the far hall and the pipes give way to these two, copied over
// them only inside the level's sky boxes, so the sun outside and the cave inside each keep their
// own depths.

// The top half of a disc in rows, sitting on `base`.
function halfDisc(x, cx, base, r) {
  for (let dy = 0; dy < r; dy++) {
    const hw = Math.round(Math.sqrt(r * r - dy * dy));
    x.fillRect(cx - hw, base - dy, hw * 2, 1);
  }
}

// A cloud: four lobes on a flat foot, white on top and shaded underneath.
function cloud(x, cx, base, s) {
  const lobes = [[-15, 6], [-5, 10], [7, 8], [17, 5]].map(([dx, r]) => [cx + Math.round(dx * s), Math.round(r * s)]);
  x.fillStyle = C.white;
  for (const [lx, r] of lobes) halfDisc(x, lx, base, r);
  const left = lobes[0][0] - lobes[0][1] - 2;
  const right = lobes[3][0] + lobes[3][1] + 2;
  x.fillRect(left, base, right - left, 3);
  x.fillRect(left + 2, base + 3, right - left - 4, 1);
  x.fillStyle = C.cloudShade;
  x.fillRect(left + 3, base + 2, right - left - 6, 1);
  x.fillRect(left + 6, base + 3, right - left - 12, 1);
  for (const [lx, r] of lobes.slice(1)) x.fillRect(lx - r + 2, base - 1, Math.max(1, r - 2), 1);
}

// A dome on a tank, `rows` high, centred on the tank's whole-pixel middle, so an odd width still
// gives whole pixels. With `light`, the left of each row is lit.
function dome(x, x0, bw, top, rows, body, light) {
  const mx = x0 + (bw >> 1);
  for (let dy = 1; dy < rows; dy++) {
    const hw = Math.max(1, Math.round((bw / 2) * Math.sqrt(1 - (dy / rows) * (dy / rows))));
    x.fillStyle = body;
    x.fillRect(mx - hw, top - dy, hw * 2, 1);
    if (light) {
      x.fillStyle = light;
      x.fillRect(mx - hw, top - dy, Math.max(1, Math.round(hw * 0.3)), 1);
    }
  }
}

// The sky, in place of the far hall: bands from a deep blue overhead to a pale horizon, each
// stippled a few rows into the next so it steps softly, clouds, and far tanks a shade off it.
function paintSky(x, w, h) {
  const bands = [[0, C.zenith], [0.32, C.air], [0.58, C.haze], [0.8, C.horizon]];
  bands.forEach(([from, colour], i) => {
    const y0 = Math.round(from * h);
    x.fillStyle = colour;
    x.fillRect(0, y0, w, h - y0);
    if (i > 0) {
      x.fillStyle = bands[i - 1][1];
      for (let r = 0; r < 6; r++) for (let c = r % 2; c < w; c += r < 2 ? 2 : r < 4 ? 4 : 8) x.fillRect(c + ((r * 3) % 4), y0 + r, 1, 1);
    }
  });
  for (let s = 20; s < w; s += 118) {
    const h0 = hash(s, 91);
    cloud(x, s + (h0 % 60), 30 + ((h0 * 7) % Math.round(h * 0.5)), 1 + (h0 % 3) * 0.35);
  }
  // Far tanks, domed, with a rail and a mast.
  for (let s = -10; s < w; s += 96) {
    const h0 = hash(s + 5, 17);
    const bw = 40 + (h0 % 26);
    const x0 = s + (h0 % 30);
    const top = Math.round(h * 0.42) + ((h0 * 5) % Math.round(h * 0.34));
    x.fillStyle = C.farTank;
    x.fillRect(x0, top, bw, h - top);
    dome(x, x0, bw, top, 10, C.farTank, null);
    x.fillStyle = C.farTank;
    x.fillRect(x0 + (bw >> 1), top - 16, 1, 8);
    x.fillStyle = C.farTankShade;
    x.fillRect(x0 + Math.round(bw * 0.68), top, bw - Math.round(bw * 0.68), h - top);
    x.fillRect(x0 - 2, top, bw + 4, 2);
    for (let y = top + 18; y < h; y += 22) x.fillRect(x0, y, bw, 1);
  }
}

// The works, in place of the pipes: nearer tanks, lit on the left, banded, railed in orange and
// joined by pipes, with more sky than tank, so the level in front of them reads.
function paintWorks(x, w, h) {
  let last = null;
  for (let s = 30; s < w; s += 236) {
    const h0 = hash(s, 23);
    const bw = 74 + (h0 % 44);
    const x0 = s + (h0 % 70);
    const top = 70 + ((h0 * 3) % Math.max(1, h - 190));
    x.fillStyle = C.midTank;
    x.fillRect(x0, top, bw, h - top);
    dome(x, x0, bw, top, 14, C.midTank, C.midTankLight);
    x.fillStyle = C.midTankLight;
    x.fillRect(x0 + 3, top, 7, h - top);
    x.fillStyle = C.midTankShade;
    x.fillRect(x0 + bw - 14, top, 14, h - top);
    for (let y = top + 22; y < h; y += 28) {
      x.fillStyle = C.midTankShade;
      x.fillRect(x0, y, bw, 1);
      x.fillStyle = C.midTankLight;
      x.fillRect(x0, y + 1, bw - 14, 1);
    }
    // The walkway round its top, railed.
    x.fillStyle = C.midTankShade;
    x.fillRect(x0 - 5, top, bw + 10, 3);
    x.fillStyle = C.midRail;
    x.fillRect(x0 - 5, top - 6, bw + 10, 1);
    for (let c = x0 - 5; c < x0 + bw + 5; c += 7) x.fillRect(c, top - 6, 1, 6);
    // A mast and a pennant.
    x.fillStyle = C.midTankShade;
    x.fillRect(x0 + (bw >> 1), top - 26, 1, 13);
    x.fillStyle = C.midRail;
    x.fillRect(x0 + (bw >> 1) + 1, top - 26, 6, 3);
    // A pipe to the tank before it.
    if (last && x0 > last.x1) {
      const y = Math.max(top, last.top) + 46;
      x.fillStyle = C.midTankShade;
      x.fillRect(last.x1, y, x0 - last.x1, 5);
      x.fillStyle = C.midTankLight;
      x.fillRect(last.x1, y, x0 - last.x1, 1);
      x.fillStyle = C.midTank;
      for (let c = last.x1 + 18; c < x0 - 4; c += 40) x.fillRect(c, y - 1, 3, 7);
    }
    last = { x1: x0 + bw, top };
  }
}

// A tile of rock where it is sunny: a stone block with its joints and a lit top, turf on anything
// that can be stood on, with blades and now and then a flower, and grass hanging under a roof.
function paintStone(x, at, tx, ty, px, py, h) {
  const open = (dx, dy) => at(tx + dx, ty + dy) !== ROCK;
  const buried = !open(0, -1) && !open(0, 1) && !open(-1, 0) && !open(1, 0) && !open(-1, -1) && !open(1, -1) && !open(-1, 1) && !open(1, 1);
  x.fillStyle = buried ? C.stoneDeep : C.stone;
  x.fillRect(px, py, TILE, TILE);
  // The joints: a course line under each block, and an upright every other tile, staggered.
  x.fillStyle = buried ? C.stoneShade : C.stoneDeep;
  x.fillRect(px, py + 7, TILE, 1);
  if ((tx + (ty % 2)) % 2 === 0) x.fillRect(px + 7, py, 1, TILE);
  if (!buried) {
    x.fillStyle = C.stoneLight;
    x.fillRect(px, py, TILE, 1);
  }
  x.fillStyle = buried ? C.stoneShade : C.stoneDeep;
  x.fillRect(px + (h % 7), py + ((h >> 3) % 7), 2, 1);
  if (h % 5 === 0) x.fillRect(px + ((h >> 2) % 6), py + (h % 6), 1, 2);
  if (!buried && h % 9 === 0) {
    x.fillStyle = C.stoneShade;
    x.fillRect(px + 1, py + 2 + (h % 3), 2, 1);
    x.fillRect(px + 3, py + 3 + (h % 3), 1, 2);
    x.fillRect(px + 4, py + 5 + (h % 3) - 1, 2, 1);
  }
  if (open(1, 0)) {
    x.fillStyle = C.stoneShade;
    x.fillRect(px + 7, py, 1, TILE);
  }
  if (open(-1, 0)) {
    x.fillStyle = C.stoneLight;
    x.fillRect(px, py, 1, TILE);
  }
  if (open(0, 1)) {
    x.fillStyle = C.stoneShade;
    x.fillRect(px, py + 7, TILE, 1);
    if (at(tx, ty + 1) === EMPTY && h % 3 === 0) {
      const len = 2 + (h % 5);
      x.fillStyle = C.grassDark;
      x.fillRect(px + (h % 6), py + 8, 1, len);
      x.fillRect(px + ((h >> 2) % 7), py + 8, 1, Math.max(1, len - 2));
      x.fillStyle = C.grass;
      x.fillRect(px + (h % 6), py + 8, 1, 1);
    }
  }
  if (open(0, -1)) {
    // Turf: a bright blade edge, two rows of grass with a ragged foot, and soil under it.
    x.fillStyle = C.soil;
    x.fillRect(px, py + 3, TILE, 3);
    x.fillStyle = C.soilDark;
    x.fillRect(px, py + 6, TILE, 1);
    x.fillRect(px + (h % 5), py + 4, 3, 1);
    x.fillStyle = C.grass;
    x.fillRect(px, py, TILE, 3);
    x.fillRect(px + (h % 6), py + 3, 2, 1);
    x.fillStyle = C.grassDark;
    x.fillRect(px + ((h >> 2) % 6), py + 2, 2, 1);
    x.fillRect(px + ((h >> 4) % 7), py + 3, 1, 1);
    x.fillStyle = C.grassLight;
    x.fillRect(px, py, TILE, 1);
    if (at(tx, ty - 1) === EMPTY) {
      if (h % 3 === 1) {
        x.fillStyle = C.grass;
        x.fillRect(px + (h % 7), py - 1, 1, 1);
        x.fillRect(px + ((h >> 1) % 7), py - 2, 1, 2);
        x.fillStyle = C.grassLight;
        x.fillRect(px + ((h >> 1) % 7), py - 2, 1, 1);
      }
      // A flower now and then: four petals round a yellow heart, on a short stem.
      if (h % 6 === 2) {
        const fx = px + 1 + ((h >> 2) % 5);
        x.fillStyle = C.grassDark;
        x.fillRect(fx, py - 2, 1, 2);
        x.fillStyle = (h >> 5) % 2 ? C.white : C.petalPink;
        x.fillRect(fx - 1, py - 4, 3, 1);
        x.fillRect(fx, py - 5, 1, 3);
        x.fillStyle = C.yellow;
        x.fillRect(fx, py - 4, 1, 1);
      }
    }
  }
}

// The parts of a list in the order they are drawn: by their picture's depth, and in the
// level's order among those of the same depth. Worked out once for each list of parts.
const ordered = new WeakMap();
function order(parts) {
  let list = ordered.get(parts);
  if (list) return list;
  const depth = (p) => PICTURES[p.kind]?.depth ?? 0;
  list = parts
    .map((p, i) => [p, i])
    .sort((a, b) => depth(a[0]) - depth(b[0]) || a[1] - b[1])
    .map(([p]) => p);
  ordered.set(parts, list);
  return list;
}

// A tile of rock, in the sun or in the cave: what the level's own rock is painted with, and what a
// picture is handed (`art.rock`) to paint rock that is not the level's yet.
function paintRock(x, at, sun, tx, ty, px, py, h) {
  if (sun(tx, ty)) return paintStone(x, at, tx, ty, px, py, h);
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
}

// The static level is painted once, at full size, and blitted by the camera each frame.
export function createArt(level) {
  const place = placeOf(level);
  const size = place.size;
  const at = place.at;
  const [vw, vh] = DRAW.view;

  const farW = vw + Math.ceil((size.pxW - vw) * DRAW.far) + 2;
  const farH = vh + Math.ceil((size.pxH - vh) * DRAW.far) + 2;
  const far = canvasOf(farW, farH);
  paintFar(far.getContext('2d'), farW, farH);
  const midW = vw + Math.ceil((size.pxW - vw) * DRAW.mid) + 2;
  const midH = vh + Math.ceil((size.pxH - vh) * DRAW.mid) + 2;
  const mid = canvasOf(midW, midH);
  paintMid(mid.getContext('2d'), midW, midH);
  // The sky and the works, the same sizes, only for a level with somewhere open to the sky.
  let sky = null;
  let works = null;
  if (skyOf(level).length) {
    sky = canvasOf(farW, farH);
    paintSky(sky.getContext('2d'), farW, farH);
    works = canvasOf(midW, midH);
    paintWorks(works.getContext('2d'), midW, midH);
  }
  const sun = (tx, ty) => sunny(level, tx, ty);

  // The wall behind the level.
  const backdrop = canvasOf(size.pxW, size.pxH);
  let x = backdrop.getContext('2d');
  paintWall(x, size, at, place.clear.wall, sun);
  paintRims(x, size, at, sun);

  const tiles = canvasOf(size.pxW, size.pxH);
  x = tiles.getContext('2d');
  // The ink round the solid tiles goes down first, so their own art covers all but its edge.
  paintInk(x, at, size);
  for (let ty = 0; ty < size.h; ty++) {
    for (let tx = 0; tx < size.w; tx++) {
      const t = at(tx, ty);
      const px = tx * TILE;
      const py = ty * TILE;
      const h = hash(tx, ty);
      if (t === ROCK) {
        paintRock(x, at, sun, tx, ty, px, py, h);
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
        // Metal with open air over it is capped, as the rim of a vessel is; in the sun the cap
        // has rust-orange trim under it.
        if (at(tx, ty - 1) === EMPTY) {
          x.fillStyle = C.white;
          x.fillRect(px, py, TILE, 1);
          if (sun(tx, ty)) {
            x.fillStyle = C.rust;
            x.fillRect(px - 1, py + 1, TILE + 2, 2);
            x.fillStyle = C.rustDark;
            x.fillRect(px - 1, py + 3, TILE + 2, 1);
          } else {
            x.fillStyle = C.silver;
            x.fillRect(px - 1, py + 1, TILE + 2, 1);
          }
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

  // Then each part paints what of it never moves, onto the wall and over the tiles, and keeps
  // what else it made for itself.
  // `rock` is what a picture covers a place with: the box's tiles (and `margin` tiles round it) painted as
  // the level's own rock is, with the box taken as rock, onto `x`, a context whose corner is the corner of
  // the box less the margin. Only rock is painted, so what lies in the margin that is not rock stays as it is.
  const rock = (x, box, margin = 1) => {
    const twin = (tx, ty) => (tx >= box.x && tx < box.x + box.w && ty >= box.y && ty < box.y + box.h ? ROCK : at(tx, ty));
    const x0 = box.x - margin;
    const y0 = box.y - margin;
    const tw = box.w + margin * 2;
    const th = box.h + margin * 2;
    const solid = (tx, ty) => inkOf(twin(tx, ty));
    x.fillStyle = C.ink;
    for (let ty = y0; ty < y0 + th; ty++)
      for (let tx = x0; tx < x0 + tw; tx++) {
        if (twin(tx, ty) !== ROCK) continue;
        let edge = false;
        for (let dy = -1; dy <= 1 && !edge; dy++) for (let dx = -1; dx <= 1 && !edge; dx++) edge = !solid(tx + dx, ty + dy);
        if (edge) x.fillRect((tx - x0) * TILE - 1, (ty - y0) * TILE - 1, TILE + 2, TILE + 2);
      }
    for (let ty = y0; ty < y0 + th; ty++)
      for (let tx = x0; tx < x0 + tw; tx++) if (twin(tx, ty) === ROCK) paintRock(x, twin, sun, tx, ty, (tx - x0) * TILE, (ty - y0) * TILE, hash(tx, ty));
    return { x: x0 * TILE, y: y0 * TILE, w: tw * TILE, h: th * TILE };
  };
  const layers = { back: backdrop.getContext('2d'), front: tiles.getContext('2d'), rock };
  const own = {};
  for (const part of order(place.parts)) own[part.id] = PICTURES[part.kind]?.paint?.(layers, part, level, place) ?? {};

  return {
    far,
    mid,
    sky,
    works,
    boxes: skyOf(level),
    backdrop,
    tiles,
    place,
    own,
    chains: findChains(size, at, place.clear.chains, sun),
    hatches: findHatches(size, at),
    // What the drawing remembers of the player, moved on only when the game's clock is.
    memory: { time: -1, ground: true, fall: 0, landAt: -9, land: 0 },
  };
}

// Chains hanging from the roof where there is room under it to sway, away from the machines:
// `keep` is every box, in level pixels, that a part keeps clear of them. They belong to the cave,
// so none hangs where it is sunny.
function findChains(size, at, keep, sun) {
  const clear = (tx, ty) => !keep.some((b) => tx * TILE >= b.x && tx * TILE < b.x + b.w && ty * TILE >= b.y && ty * TILE < b.y + b.h);
  const out = [];
  let lastX = -99;
  for (let tx = 2; tx < size.w - 2; tx++) {
    for (let ty = 1; ty < size.h - 10; ty++) {
      if (at(tx, ty) !== ROCK || at(tx, ty + 1) !== EMPTY) continue;
      let room = 0;
      while (room < 12 && at(tx, ty + 1 + room) === EMPTY) room++;
      const h = hash(tx * 3, ty * 5);
      if (room < 9 || h % 13 !== 0 || tx - lastX < 9 || !clear(tx, ty) || sun(tx, ty + 1)) continue;
      out.push({ x: tx * TILE + 3 + (h % 3), y: (ty + 1) * TILE, len: 16 + ((h * 7) % 28), phase: h * 0.37 });
      lastX = tx;
    }
  }
  return out;
}

// What is on screen this frame, in level pixels, for anything to ask before it draws, and what
// each picture is handed as `view`: with the level's `place`, the part's `own`, set for each, and
// the picture's clock.
const view = { x: 0, y: 0, w: 0, h: 0, place: null, own: null, clock: 0, controls: null, motion: 1, inking: false };
const seen = (x, y, w, h) => onScreen(view, x, y, w, h);
const ownOf = (art, part) => (art.own[part.id] ??= {});

// The drawing's memory of the player: a landing, from the speed they came down at. Moved on only
// when the game's clock is, and wiped when the clock goes back, as it does on a restart.
function remember(mem, g) {
  if (g.time === mem.time) return;
  if (g.time < mem.time) Object.assign(mem, { ground: true, fall: 0, landAt: -9, land: 0 });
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
  mem.time = g.time;
}

// The part of a layer that lands in the screen's box from (x0, y0) to (x1, y1) when the layer is
// slid by (ox, oy), unscaled and never read from outside the layer.
function copyPart(ctx, src, x0, y0, x1, y1, ox, oy) {
  const sx = Math.max(0, x0 + ox);
  const sy = Math.max(0, y0 + oy);
  const w = Math.min(src.width, x1 + ox) - sx;
  const h = Math.min(src.height, y1 + oy) - sy;
  if (w > 0 && h > 0) ctx.drawImage(src, sx, sy, w, h, sx - ox, sy - oy, w, h);
}

// Behind the liquid: the depths, the wall, the stage's own small things, and what of each part
// sits behind the water. `cam` is the view's corner in level pixels and `clock`, the picture's
// clock: it runs whenever the picture is alive, on the title as well as in play, where the game's
// stands still but for play. Without one the game's clock is the picture's.
export function drawBack(ctx, art, g, cam) {
  const cx = Math.round(cam.x);
  const cy = Math.round(cam.y);
  const vw = ctx.canvas.width;
  const vh = ctx.canvas.height;
  Object.assign(view, { x: cx, y: cy, w: vw, h: vh, place: art.place, clock: cam.clock ?? g.time, controls: cam.controls ?? null, motion: cam.motion ?? 1 });
  remember(art.memory, g);

  if (vw > art.far.width || vh > art.far.height) {
    ctx.fillStyle = C.pitch;
    ctx.fillRect(0, 0, vw, vh);
  }
  ctx.drawImage(art.far, -Math.min(Math.round(cx * DRAW.far), art.far.width - vw), -Math.min(Math.round(cy * DRAW.far), art.far.height - vh));
  const farX = Math.min(Math.round(cx * DRAW.far), art.far.width - vw);
  const farY = Math.min(Math.round(cy * DRAW.far), art.far.height - vh);
  const midX = Math.min(Math.round(cx * DRAW.mid), art.mid.width - vw);
  const midY = Math.min(Math.round(cy * DRAW.mid), art.mid.height - vh);
  ctx.drawImage(art.far, -farX, -farY);
  ctx.drawImage(art.mid, -midX, -midY);
  // Inside each sky box on screen the sky and the works are copied over the cave's depths, each at
  // its own layer's slide.
  if (art.sky) {
    for (const b of art.boxes) {
      const x0 = Math.max(0, b.x - cx);
      const y0 = Math.max(0, b.y - cy);
      const x1 = Math.min(vw, b.x + b.w - cx);
      const y1 = Math.min(vh, b.y + b.h - cy);
      if (x1 <= x0 || y1 <= y0) continue;
      copyPart(ctx, art.sky, x0, y0, x1, y1, farX, farY);
      copyPart(ctx, art.works, x0, y0, x1, y1, midX, midY);
    }
  }
  ctx.drawImage(art.backdrop, -cx, -cy);
  ctx.save();
  ctx.translate(-cx, -cy);

  // The chains and the mushrooms keep the game's clock, and stand still on the title as they
  // always have: the lights pulse the mushrooms' glow by the game's clock too, and the two must agree.
  for (const c of art.chains) drawChain(ctx, c, g.time);
  for (const m of art.place.mushrooms) drawMushrooms(ctx, m, g.time);
  for (const part of order(g.parts)) {
    const pic = PICTURES[part.kind];
    if (!pic?.back) continue;
    view.own = ownOf(art, part);
    pic.back(ctx, part, g, view);
  }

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

// In front of the liquid: what of each part sits under the tiles, the tiles, the hatches, every
// part, and the player. `cam` is as `drawBack` takes it.
export function drawFront(ctx, art, g, cam) {
  const cx = Math.round(cam.x);
  const cy = Math.round(cam.y);
  const vw = ctx.canvas.width;
  const vh = ctx.canvas.height;
  Object.assign(view, { x: cx, y: cy, w: vw, h: vh, place: art.place, clock: cam.clock ?? g.time, controls: cam.controls ?? null, motion: cam.motion ?? 1 });
  remember(art.memory, g);
  ctx.clearRect(0, 0, vw, vh);
  ctx.save();
  ctx.translate(-cx, -cy);

  const parts = order(g.parts);
  for (const part of parts) {
    const pic = PICTURES[part.kind];
    if (!pic?.under) continue;
    view.own = ownOf(art, part);
    pic.under(ctx, part, g, view);
  }
  ctx.drawImage(art.tiles, 0, 0);
  // Each thing in front is drawn twice, its ink and then itself, so all its ink lies under all
  // its stuff and shows only round its edge, over whatever was drawn before it.
  const ink = inked(ctx, -cx, -cy);
  for (const f of art.hatches) {
    drawHatch(ink, f, g.player, true);
    ink.flush();
    drawHatch(ctx, f, g.player);
  }
  for (const part of parts) {
    const pic = PICTURES[part.kind];
    if (!pic?.front) continue;
    view.own = ownOf(art, part);
    view.inking = true;
    pic.front(ink, part, g, view);
    ink.flush();
    view.inking = false;
    pic.front(ctx, part, g, view);
  }

  drawPlayer(ink, g.player, g.time, art.memory, true);
  ink.flush();
  drawPlayer(ctx, g.player, g.time, art.memory);
  ctx.restore();
}


// Each run of hatch tiles, from the level's tiles: its top-left corner and its height, in pixels.
function findHatches(size, at) {
  const out = [];
  for (let tx = 0; tx < size.w; tx++)
    for (let ty = 0; ty < size.h; ty++) {
      if (at(tx, ty) !== HATCH || at(tx, ty - 1) === HATCH) continue;
      let h = 0;
      while (at(tx, ty + h) === HATCH) h++;
      out.push({ x: tx * TILE, y: ty * TILE, h: h * TILE });
    }
  return out;
}

// A hatch: a plate hung from a hinge at the top of its run, with a kick plate at its foot and an
// arrow on its face, so it reads as a door and not as a wall. While the player is going through
// it, it is drawn swung aside the way they are going: the game knows nothing of that, it is
// worked out from where the player is, so the hatch is drawn from the tiles and the player alone.
// `inking` is set for the ink pass, which needs only the plate: what is on its face lies inside it.
function drawHatch(ctx, f, p, inking = false) {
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
  if (inking) return;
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

// `inking` is set for the ink pass, which leaves out the flames: they are light, not stuff.
function drawPlayer(ctx, p, time, mem, inking = false) {
  const x = Math.round(p.x);
  const y = Math.round(p.y);
  if (!seen(x - 4, y - 4, T.playerW + 8, T.playerH + 16)) return;
  const flip = p.facing < 0;
  const at = (dx) => (flip ? x - dx : x + dx);
  const o = pose(p, time, mem);
  if (!inking && p.thrusting) drawFlame(ctx, p, x, y + o.by, flip, time);
  else if (!inking && p.burning) drawBurn(ctx, p, x, y + o.by, flip, time);
  // Legs stand on the same floor however many rows they have.
  sprite(ctx, o.legs, at(o.lx), y + T.playerH - o.legs.length + o.ly, flip, SPRITE_KEY);
  // A body lifted off its legs keeps its hips on them.
  if (o.by < 0) sprite(ctx, o.body.slice(-1), x, y + HEAD.length + o.body.length - 1, flip, SPRITE_KEY);
  sprite(ctx, o.body, x, y + HEAD.length + o.by, flip, SPRITE_KEY);
  sprite(ctx, o.head, at(o.hx), y + o.hy, flip, SPRITE_KEY);
  if (o.hand) {
    ctx.fillStyle = C.leather;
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

// The down burn's flame: the jet's turned over, rising from the top of the pack past the back of
// the head, a white-hot root, a yellow body that flutters, an orange tip, trailing back from the
// way the player is going, and a pixel longer in a fast dive.
function drawBurn(ctx, p, x, y, flip, time) {
  const fx = flip ? x + 8 : x;
  const root = y + HEAD.length - 1;
  const len = 4 + (Math.floor(time * 30) % 3) + (p.vy > 60 ? 1 : 0);
  const trail = Math.abs(p.vx) > 40 ? -Math.sign(p.vx) : 0;
  const flick = Math.floor(time * 45) % 2;
  ctx.fillStyle = C.white;
  ctx.fillRect(fx, root, 2, 1);
  ctx.fillStyle = C.yellow;
  ctx.fillRect(fx, root - (len - 3), 2, len - 3);
  ctx.fillStyle = C.white;
  ctx.fillRect(fx + flick, root - 1, 1, 1);
  ctx.fillStyle = C.orange;
  ctx.fillRect(fx, root - (len - 2), 2, 1);
  ctx.fillRect(fx + (trail > 0 ? 1 : trail < 0 ? 0 : flick), root - (len - 1), 1, 1);
  ctx.fillStyle = C.red;
  ctx.fillRect(fx + (trail > 0 ? 1 : trail < 0 ? 0 : 1 - flick) + trail, root - len, 1, 1);
}
