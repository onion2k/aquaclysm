// What is seen of a mural: a riveted plaque on the wall behind the water, with a picture on it
// that shows the player what to do, and no word in it. What never moves in it is painted once
// with the wall; what moves (a figure rising on its flame, a key pressed, a gauge filling) is
// drawn each frame over it, and plays through its moves only while the lesson still matters:
// until the part named in its `until` has worked, or always if it names none. While it matters
// its rim is brighter. It gives no light of its own: the lamps on the walls show it well enough,
// and the post pass has only so many lights, which three murals on the first screen would take
// from the bursts that answer what the player does.
//
// The pictures are drawn for anyone who has never seen the game and cannot read English: a
// small figure of the player, the flame of the jetpack, the red valve, water, ice, the
// fuel gauge as the readouts draw it, and arrows. Keys carry what their caps carry, a pad its
// d-pad's arrows and its A, as the drawing is handed them (`view.controls`, which src/main.js hands
// with the view: `{ show: 'keys' | 'pad' | 'thumbs', caps: { left, right, jet } }`, each cap rows of
// a picture five wide at most and five tall); handed nothing, the keys carry arrows. The picture
// names no key itself. They are kept to whole pixels in the palette, as everything in the level is.
import { C, LIQUID } from '../palette.js';
import { sprite, seen, around, wantsPlate } from './common.js';
import { GEM, GEM_KEY, GOLD, GOLD_KEY } from './gem.js';

// The picture's own numbers, lent to `DRAW` in src/draw.js. `muralRate` is how many moves of a
// picture are played a second while it matters.
const PICTURE = { muralRate: 1.6 };

// The letters the pictures are drawn in, each a colour of the palette.
const KEY = { W: C.white, S: C.silver, T: C.steel, L: C.slate, D: C.deep, N: C.night, Y: C.yellow, O: C.orange, R: C.red, P: C.plum, G: C.green, M: C.lime, B: C.blue, K: C.sky, C: C.cyan, A: C.teal, H: C.hair, F: C.skin, E: C.leather };

// The figure, the player as they are drawn and facing right: standing, flying (legs together) and
// falling (limbs out). H is their hair, K the goggles' lens, F their face and arm, T their top, S
// their trousers and E the leather on hand and foot. The pack, steel between two orange bands, is
// on their back, and the flame comes from under it.
const STAND = ['..HHH..', '.HHHKK.', '.HFFFF.', 'OOTTTT.', 'SSTTTFE', 'OOTTT..', '..S.S..', '..E.E..'];
const FLY = ['..HHH..', '.HHHKK.', '.HFFFF.', 'OOTTTT.', 'SSTTTT.', 'OOTTT..', '..SS...', '..EE...'];
const FALL = ['..HHH.E', '.HHHKKF', '.HFFFF.', 'OOTTTT.', 'SSTTTT.', 'OOTTT..', '.S...S.', '.E...E.'];
const FLAME = ['YW', 'OY', 'OY', '.O', '.R'];
const UP = ['..Y..', '.YYY.', 'YYYYY', '..Y..', '..Y..', '..Y..'];
const RIGHT = ['...Y..', '...YY.', 'YYYYYY', '...YY.', '...Y..'];
const VALVE = ['..XXX..', '.X.X.X.', 'X..X..X', 'XXXWXXX', 'X..X..X', '.X.X.X.', '..XXX..'];
const BURST = ['Y...Y', '.Y.Y.', '..W..', '.Y.Y.', 'Y...Y'];
const SPROUT = ['M...M', '.M.M.', '..G..', '..G..', '..G..'];
const FLOWER = ['..RRR..', '.RYYYR.', '.RYWYR.', '.RYYYR.', '..RRR..', '...G...', '.MMG...', '...GMM.', '...G...'];
// A block, as a key cap carries it when it is handed no key: a square outline, five by five.
const BLOCK_CAP = ['XXXXX', 'X...X', 'X...X', 'X...X', 'XXXXX'];
// A key cap's arrow, five by five, pointing up; the others are it turned.
const ARROW_UP = ['..X..', '.XXX.', 'XXXXX', '..X..', '..X..'];
const ARROW_LEFT = ['..X..', '.XX..', 'XXXXX', '.XX..', '..X..'];
const ARROW_RIGHT = ARROW_LEFT.map((r) => [...r].reverse().join(''));
const ARROW_DOWN = [...ARROW_UP].reverse();
// A fingertip pressing from above, and a thumb pressing from below.
const FINGER = ['SWS', 'SWS', 'SWS', '.S.'];
const THUMB = ['..SS..', '.SWWS.', 'SWWWWS', 'SWWWWS', 'SWWWWS'];
// Round touch buttons, as the screen's are: small and large.
const ROUND9 = ['..XXXXX..', '.X.....X.', 'X.......X', 'X.......X', 'X.......X', 'X.......X', 'X.......X', '.X.....X.', '..XXXXX..'];
const ROUND7 = ['.XXXXX.', 'X.....X', 'X.....X', 'X.....X', 'X.....X', 'X.....X', '.XXXXX.'];
const ROUND11 = ['...XXXXX...', '.XX.....XX.', '.X.......X.', 'X.........X', 'X.........X', 'X.........X', 'X.........X', 'X.........X', '.X.......X.', '.XX.....XX.', '...XXXXX...'];
const TRI_UP = ['..X..', '.XXX.', 'XXXXX'];
const TRI_LEFT = ['..X', '.XX', 'XXX', '.XX', '..X'];
const TRI_RIGHT = TRI_LEFT.map((r) => [...r].reverse().join(''));
const TRI_DOWN = [...TRI_UP].reverse();
// The jetpack's flame turned over, rising from the pack, as the down burn draws it.
const FLAME_UP = [...FLAME].reverse();
// An arrow down, the way a dive goes.
const DOWN = [...UP].reverse();

// A pen for one picture: everything it draws is at whole pixels from the plaque's corner.
function pen(ctx, ox, oy) {
  return {
    rect(x, y, w, h, colour) {
      ctx.fillStyle = colour;
      ctx.fillRect(ox + x, oy + y, w, h);
    },
    spr(rows, x, y, key = KEY, flip = false) {
      sprite(ctx, rows, ox + x, oy + y, flip, key);
    },
    // The plate a vessel wears when it wants one liquid.
    plate(wants, x, y) {
      wantsPlate(ctx, wants, ox + x, oy + y);
    },
  };
}

// A strip of ground as the level's ledges are: moss along the top of the stone.
function ground(p, x, y, w) {
  p.rect(x, y, w, 1, C.green);
  p.rect(x, y + 1, w, 2, C.steel);
  p.rect(x, y + 2, w, 1, C.slate);
}

// A key cap, nine by eight: lit along its top and left, in shadow along its bottom and right, and
// what it carries in the middle of its face.
function cap(p, x, y, face, down = false) {
  p.rect(x, y, 9, 1, C.silver);
  p.rect(x, y, 1, 8, C.silver);
  p.rect(x + 8, y, 1, 8, C.steel);
  p.rect(x, y + 7, 9, 1, C.steel);
  p.rect(x + 1, y + 1, 7, 6, down ? C.yellow : C.slate);
  p.spr(face, x + 2 + Math.floor((5 - face[0].length) / 2), y + 1, down ? C.night : C.white);
}
// What the caps carry when the drawing is handed nothing: arrows.
const ARROWS = { left: ARROW_LEFT, right: ARROW_RIGHT, jet: ARROW_UP, down: ARROW_DOWN, place: BLOCK_CAP };
// The rows a cap is to carry: what was handed, if it is a picture that fits, or the arrow.
const capOf = (caps, k) => {
  const r = caps?.[k];
  return Array.isArray(r) && r.length === 5 && r.every((row) => typeof row === 'string' && row.length >= 1 && row.length <= 5 && row.length === r[0].length) ? r : ARROWS[k];
};

// A round touch button with its arrow, lit yellow while pressed.
function round(p, shape, x, y, tri, down = false) {
  const n = shape.length;
  const t = tri[0].length;
  if (down) {
    p.rect(x + 2, y + 1, n - 4, n - 2, C.yellow);
    p.rect(x + 1, y + 2, n - 2, n - 4, C.yellow);
  }
  p.spr(shape, x, y, down ? C.yellow : C.silver);
  p.spr(tri, x + Math.floor((n - t) / 2), y + Math.floor((n - tri.length) / 2), down ? C.night : C.white);
}

// The figure, with its flame under it while it flies.
function figure(p, pose, x, y, flip = false) {
  p.spr(pose === 'stand' ? STAND : pose === 'fall' ? FALL : FLY, x, y, KEY, flip);
  if (pose === 'fly') p.spr(FLAME, flip ? x + 5 : x, y + 6, KEY, flip);
}

// A run of dots, the way a thing went.
const trail = (p, points, colour = C.steel) => points.forEach(([x, y]) => p.rect(x, y, 1, 1, colour));

// <lessons-helpers>
// Shared by the lessons of the help screen: a pulley, a spark, the twin burner and its plinth as the gift's picture draws them, a stream, a pool.
const PULLEY = ['.XXX.', 'X...X', 'X.W.X', 'X...X', '.XXX.'];
const SPARK = ['.W.', 'WYW', '.W.'];
const GIFT_KEY = { W: C.white, L: C.silver, S: C.steel, M: C.slate, Y: C.yellow, O: C.orange, R: C.red };
const TWIN = ['.WL.WL.', '.LS.LS.', '.LS.LS.', '.SMSSM.', '.SM.SM.', '.YO.YO.', '..R..R.'];
const PLINTH = ['LLLLLLLLLLL', 'SSSSSSSSSSS', '..MSSWSSM..', '..MSSSSSM..', '..MSWSSSM..', '..MSSSSSM..', '.MMMMMMMMM.', 'MMMMMMMMMMM'];
const WANTS = ['water', 'yellow', 'green'];
// A stream falling, its right edge lit; a pool of water, its top lit.
const fall = (p, x, y0, y1, w = 2) => {
  p.rect(x, y0, w, y1 - y0, C.sky);
  p.rect(x + w - 1, y0, 1, y1 - y0, C.cyan);
};
const pool = (p, x, y, w, h) => {
  p.rect(x, y, w, h, C.blue);
  p.rect(x, y, w, 1, C.cyan);
};
// </lessons-helpers>
// The pictures, each { w, h, moves, still, base(p), move(p, m) }: its size in pixels, how many
// moves it plays while it matters, the move it rests on otherwise, what of it is painted once,
// and what is drawn each frame for move `m`.
// The figure on the right of a picture of the controls, doing what the control in use does: move
// 1 walks right, 2 flies, 3 walks left. `dy` puts it lower.
function doing(p, m, dy) {
  if (m === 2) {
    figure(p, 'fly', 32, 7 + dy);
    trail(p, [[34, 18 + dy], [34, 20 + dy], [34, 22 + dy]]);
  } else if (m === 1) {
    figure(p, 'stand', 36, 17 + dy);
    trail(p, [[31, 19 + dy], [29, 19 + dy], [32, 21 + dy], [30, 21 + dy]]);
  } else if (m === 3) {
    figure(p, 'stand', 28, 17 + dy, true);
    trail(p, [[37, 19 + dy], [39, 19 + dy], [36, 21 + dy], [38, 21 + dy]]);
  } else figure(p, 'stand', 32, 17 + dy);
}

// The three pictures of the controls are one size, so the plaque painted once on the wall holds
// whichever is shown; each draws all of itself each frame, `caps` being what the drawing was handed.
export const PICTURES = {
  // The controls on a keyboard: the keys as they are, and the figure doing what each does. The
  // one on top flies.
  keys: {
    w: 46,
    h: 34,
    moves: 4,
    still: 2,
    controls: true,
    base() {},
    move(p, m, caps) {
      ground(p, 27, 27, 17);
      cap(p, 10, 6, capOf(caps, 'jet'), m === 2);
      cap(p, 5, 16, capOf(caps, 'left'), m === 3);
      cap(p, 15, 16, capOf(caps, 'right'), m === 1);
      const finger = [null, [18, 12], [13, 2], [8, 12]][m];
      if (finger) p.spr(FINGER, finger[0], finger[1]);
      doing(p, m, 2);
    },
  },
  // The controls on a gamepad: its d-pad, left and right lit in turn, and its A, which flies.
  pad: {
    w: 46,
    h: 34,
    moves: 4,
    still: 2,
    controls: true,
    base() {},
    move(p, m, caps) {
      ground(p, 27, 27, 17);
      // The pad's body, a rounded slab, with the d-pad on the left and A on the right.
      p.rect(3, 9, 22, 18, C.slate);
      p.rect(2, 11, 24, 14, C.slate);
      p.rect(3, 9, 22, 1, C.steel);
      // The d-pad: a cross, its left and right arms lit while they are pressed.
      p.rect(8, 16, 3, 9, C.night);
      p.rect(4, 19, 11, 3, C.night);
      p.rect(4, 19, 3, 3, m === 3 ? C.yellow : C.night);
      p.rect(12, 19, 3, 3, m === 1 ? C.yellow : C.night);
      p.spr(capOf(caps, 'left'), 3, 12, m === 3 ? C.yellow : C.silver);
      p.spr(capOf(caps, 'right'), 11, 12, m === 1 ? C.yellow : C.silver);
      // The A button, round, lit while it flies, carrying what it was handed.
      const face = capOf(caps, 'jet');
      if (m === 2) p.rect(18, 15, 5, 5, C.yellow);
      p.spr(ROUND7, 17, 14, m === 2 ? C.yellow : C.silver);
      p.spr(face, 18 + Math.floor((5 - face[0].length) / 2), 15, m === 2 ? C.night : C.white);
      // A thumb on the A while it flies; the d-pad's lit arm says the walk.
      if (m === 2) p.spr(FINGER, 19, 9);
      doing(p, m, 2);
    },
  },
  // The controls on a phone: the round buttons where the screen has them, a thumb on the one in
  // use, and the figure doing what it does. The big one, bottom right, flies.
  thumbs: {
    w: 46,
    h: 34,
    moves: 4,
    still: 2,
    controls: true,
    base() {},
    move(p, m) {
      ground(p, 14, 19, 18);
      round(p, ROUND9, 2, 23, TRI_LEFT, m === 3);
      round(p, ROUND9, 12, 23, TRI_RIGHT, m === 1);
      round(p, ROUND11, 33, 21, TRI_UP, m === 2);
      const thumb = [null, [14, 28], [36, 27], [4, 28]][m];
      if (thumb) p.spr(THUMB, thumb[0], thumb[1]);
      if (m === 2) figure(p, 'fly', 20, 2);
      else if (m === 1) figure(p, 'stand', 24, 11);
      else if (m === 3) figure(p, 'stand', 16, 11, true);
      else figure(p, 'stand', 20, 11);
    },
  },
  // The jetpack lifts: the figure on the ground, then high over it on its flame.
  fly: {
    w: 30,
    h: 30,
    moves: 4,
    still: 3,
    base(p) {
      ground(p, 3, 25, 24);
      p.spr(FLY, 7, 17, C.slate);
      p.spr(UP, 21, 4);
    },
    move(p, m) {
      const y = [17, 13, 9, 4][m];
      if (m === 0) return figure(p, 'stand', 7, y);
      figure(p, 'fly', 7, y);
      trail(p, [[9, 24], [9, 22], [9, 20], [9, 18]].filter(([, ty]) => ty > y + 11));
    },
  },
  // A valve is flown into: up from a ledge on the flame, into the red wheel, which turns green
  // and lets the water go.
  valve: {
    w: 40,
    h: 30,
    moves: 5,
    still: 4,
    base(p) {
      ground(p, 2, 25, 13);
      p.rect(25, 1, 13, 2, C.steel);
      p.rect(32, 3, 1, 3, C.steel);
      trail(p, [[9, 21], [11, 17], [14, 13], [18, 10]], C.silver);
    },
    move(p, m) {
      const at = [
        [5, 17],
        [8, 12],
        [13, 8],
        [20, 6],
        [22, 6],
      ][m];
      figure(p, m === 0 ? 'stand' : 'fly', at[0], at[1]);
      p.spr(VALVE, 29, 6, { X: m >= 4 ? C.lime : C.red, W: C.white });
      if (m === 3) p.spr(BURST, 26, 4);
      if (m === 4)
        [
          [31, 15],
          [33, 18],
          [30, 21],
          [32, 24],
          [34, 22],
        ].forEach(([x, y]) => {
          p.rect(x, y, 1, 2, C.sky);
          p.rect(x, y, 1, 1, C.cyan);
        });
    },
  },
  // Fuel comes back on the ground: in the air the gauge runs dry and red; standing on a ledge
  // it fills again, yellow, as the readouts' gauge does.
  refuel: {
    w: 48,
    h: 30,
    moves: 5,
    still: 3,
    base(p) {
      p.rect(3, 3, 16, 5, C.slate);
      p.rect(4, 4, 1, 3, C.red);
      p.spr(FALL, 7, 12);
      trail(p, [[8, 9], [12, 8], [10, 10]], C.steel);
      p.rect(8, 21, 1, 1, C.orange);
      p.spr(RIGHT, 21, 13);
      ground(p, 29, 25, 16);
      p.rect(29, 3, 16, 5, C.slate);
      p.spr(STAND, 33, 17);
    },
    move(p, m) {
      p.rect(30, 4, [2, 5, 8, 11, 14][m], 3, C.yellow);
    },
  },
  // Ice melts under the flame: the figure hovers over a block of ice, and the flame opens a hole
  // in it that drips.
  melt: {
    w: 36,
    h: 30,
    moves: 4,
    still: 3,
    base(p) {
      p.rect(9, 15, 18, 9, C.blue);
      p.rect(10, 16, 16, 7, C.cyan);
      p.rect(10, 16, 16, 1, C.white);
      p.rect(24, 17, 2, 6, C.sky);
    },
    move(p, m) {
      figure(p, 'fly', 13, 1);
      p.rect(14, 11, 1, 2 + m, C.orange);
      if (m >= 1) p.rect(13, 16, 4, 2 * m, C.night);
      if (m >= 2) p.rect(14, 16 + 2 * m, 2, 1, C.sky);
      if (m === 3)
        [
          [14, 25],
          [16, 27],
          [13, 28],
        ].forEach(([x, y]) => p.rect(x, y, 1, 1, C.sky));
    },
  },
  // The ember: in a corridor under a roof of rock the figure hovers by a plug of ice that no flame from
  // above could reach, and the heat goes out to its side and over its head, and the plug melts away.
  ember: {
    w: 36,
    h: 30,
    moves: 4,
    still: 3,
    base(p) {
      ground(p, 2, 25, 32);
      p.rect(2, 7, 32, 5, C.slate);
      p.rect(2, 11, 32, 1, C.steel);
      p.rect(22, 12, 7, 13, C.blue);
      p.rect(23, 12, 5, 13, C.cyan);
      p.rect(23, 12, 5, 1, C.white);
      p.rect(26, 14, 2, 10, C.sky);
    },
    move(p, m) {
      figure(p, 'fly', 11, 13);
      if (m >= 1) trail(p, [[19, 16], [21, 18], [19, 20]], C.orange);
      if (m >= 1) p.rect(22, 12, [0, 2, 4, 7][m], 13, C.night);
      if (m >= 2) trail(p, [[20, 14], [20, 22], [16, 12]], C.yellow);
      if (m === 3)
        [
          [24, 25],
          [27, 25],
          [22, 24],
        ].forEach(([x, y]) => p.rect(x, y, 1, 1, C.sky));
    },
  },
  // The keel: the figure stands in a stream with no key pressed and no flame lit, half under, and the stream carries it
  // along, a pace at a time, the water running by its legs.
  keel: {
    w: 40,
    h: 30,
    moves: 4,
    still: 3,
    base(p) {
      ground(p, 2, 25, 36);
      p.spr(RIGHT, 14, 4);
    },
    move(p, m) {
      const x = [3, 9, 15, 21][m];
      figure(p, 'stand', x, 17);
      p.rect(2, 22, 36, 3, C.blue);
      p.rect(2, 22, 36, 1, C.cyan);
      trail(p, [[x - 2, 23], [x - 3, 24]], C.sky);
      trail(p, [[x + 10, 23], [x + 13, 24], [x + 15, 23]], C.sky);
    },
  },
  // The tower is the way down (level seventeen): a channel of rock with a stream in it, the figure carried down it with nothing pressed, an arrow down beside it, and the arrow up crossed out in red.
  tower: {
    w: 40,
    h: 30,
    moves: 4,
    still: 3,
    base(p) {
      p.rect(2, 2, 3, 26, C.slate);
      p.rect(25, 2, 3, 26, C.slate);
      p.rect(5, 2, 20, 26, C.night);
      p.spr(DOWN, 31, 3);
      p.spr(UP, 31, 15);
      [[30, 14], [31, 15], [32, 16], [33, 17], [34, 18], [35, 19], [36, 20], [36, 14], [35, 15], [34, 16], [33, 17], [32, 18], [31, 19], [30, 20]].forEach(([x, y]) => p.rect(x, y + 3, 1, 1, C.red));
    },
    move(p, m) {
      const y = [3, 9, 15, 17][m];
      p.rect(8, 2, 14, 26, C.blue);
      p.rect(8, 2, 1, 26, C.cyan);
      p.rect(21, 2, 1, 26, C.cyan);
      figure(p, 'stand', 11, y);
      trail(p, [[10, y + 9], [12, y + 10], [20, y + 7], [18, y + 9]], C.sky);
    },
  },
  // A fall turned by a roof of blocks: a mouth in the ceiling beside a wall of rock, a drain floor under it and a jar off to the left under its funnel. Move 0, the
  // stream falls straight from the mouth to the floor and is lost; 1, the figure sets a first block under the mouth, dry; 2, three side by side; 3, where it rests, the
  // stream lands on them, runs off their far end and falls into the jar.
  roof: {
    w: 46,
    h: 34,
    moves: 4,
    still: 3,
    base(p) {
      p.rect(2, 2, 24, 2, C.steel);
      p.rect(37, 2, 7, 30, C.steel);
      p.rect(37, 2, 1, 30, C.silver);
      p.rect(26, 2, 1, 3, C.steel);
      p.rect(36, 2, 1, 3, C.steel);
      // The jar and its funnel.
      p.rect(4, 23, 1, 9, C.silver);
      p.rect(15, 23, 1, 9, C.silver);
      p.rect(4, 31, 12, 1, C.silver);
      trail(p, [[2, 19], [3, 20], [4, 21], [5, 22], [17, 19], [16, 20], [15, 21], [14, 22]], C.silver);
      // The floor the fall is lost through.
      for (let x = 19; x < 37; x += 2) p.rect(x, 31, 1, 1, C.steel);
    },
    move(p, m) {
      const stream = (y0, y1) => {
        p.rect(29, y0, 5, y1 - y0, C.sky);
        p.rect(33, y0, 1, y1 - y0, C.cyan);
      };
      const plank = (i) => {
        p.rect(33 - 3 * i, 12, 3, 3, C.orange);
        p.rect(33 - 3 * i, 12, 1, 3, C.red);
      };
      if (m === 0) stream(4, 31);
      if (m === 1) {
        plank(0);
        figure(p, 'fly', 25, 5);
      }
      if (m >= 2) for (let i = 0; i < 3; i++) plank(i);
      if (m === 3) {
        stream(4, 12);
        p.rect(24, 10, 12, 2, C.sky);
        p.rect(24, 10, 12, 1, C.cyan);
        [[22, 11], [20, 12], [18, 13], [16, 14], [14, 16], [12, 18], [11, 20], [10, 22]].forEach(([x, y]) => p.rect(x, y, 2, 2, C.sky));
        p.rect(5, 26, 10, 5, C.blue);
        p.rect(5, 26, 10, 1, C.cyan);
      }
    },
  },
  // A lever is walked into, and swings over.
  lever: {
    w: 36,
    h: 30,
    moves: 4,
    still: 3,
    base(p) {
      ground(p, 2, 25, 32);
      p.rect(22, 22, 6, 3, C.slate);
    },
    move(p, m) {
      figure(p, 'stand', [4, 9, 13, 14][m], 17);
      const over = m === 3;
      for (let i = 0; i < 6; i++) p.rect(over ? 25 + Math.floor(i / 2) : 24 - Math.floor(i / 2), 21 - i, 1, 1, C.steel);
      p.rect(over ? 27 : 21, 14, 2, 2, C.red);
      if (over) trail(p, [[20, 11], [22, 9], [25, 8], [28, 9], [30, 11]], C.yellow);
    },
  },
  // A fountain is ridden: standing on its column of water, the figure is carried up.
  fountain: {
    w: 30,
    h: 30,
    moves: 4,
    still: 3,
    base(p) {
      ground(p, 2, 25, 26);
      p.rect(11, 23, 8, 2, C.steel);
      p.spr(UP, 23, 4);
    },
    move(p, m) {
      const h = [3, 7, 10, 13][m];
      p.rect(12, 23 - h, 6, h, C.blue);
      p.rect(13, 23 - h, 4, h, C.sky);
      p.rect(12, 22 - h, 6, 1, C.cyan);
      figure(p, 'stand', 12, 14 - h);
    },
  },
  // Water makes a sprout flower: a drop on a sprout, then the flower.
  bloom: {
    w: 36,
    h: 30,
    moves: 3,
    still: 1,
    base(p) {
      p.rect(2, 25, 32, 1, C.plum);
      p.rect(2, 26, 32, 2, C.slate);
      p.spr(SPROUT, 5, 20);
      p.spr(RIGHT, 14, 15);
      p.spr(FLOWER, 24, 16);
    },
    move(p, m) {
      const y = [6, 11, 16][m];
      p.rect(7, y, 1, 3, C.sky);
      p.rect(7, y, 1, 1, C.white);
    },
  },
  // A sprout watered by hand: the figure in a trough of water with the jetpack lit, the water thrown
  // out over the trough's lip in an arc, down onto a ledge where a sprout stands, which flowers.
  splash: {
    w: 48,
    h: 30,
    moves: 4,
    still: 3,
    base(p) {
      // The trough, glass-walled, up on the right; the ledge down on the left.
      pool(p, 28, 10, 16, 7);
      p.rect(27, 8, 1, 10, C.silver);
      p.rect(44, 8, 1, 10, C.silver);
      p.rect(27, 17, 18, 1, C.steel);
      ground(p, 3, 25, 18);
    },
    move(p, m) {
      figure(p, m === 0 ? 'stand' : 'fly', 33, m === 0 ? 5 : 3);
      if (m === 1) trail(p, [[26, 6], [24, 5], [29, 7], [43, 7], [46, 6]], C.sky);
      if (m === 2) trail(p, [[24, 6], [21, 7], [19, 10], [17, 13], [16, 16]], C.sky);
      if (m === 3) trail(p, [[16, 14], [15, 17], [14, 20], [13, 23], [11, 24], [15, 24]], C.sky);
      if (m === 3) p.spr(FLOWER, 8, 16);
      else p.spr(SPROUT, 9, 20);
    },
  },
  // The down burn: the figure standing on a slab of ice with the pack turned over, its flame rising,
  // and the ice melting away under its feet, a tile wider than it on each side, until it drops
  // through; beside it the control for down as bound, pressed while it burns. One picture for each
  // way the controls are worked, as the controls' own are, and one size with them.
  // A pump is turned by a wheel, and water falling on the wheel turns it: a stream comes down onto
  // the wheel, the wheel turns, and the pump on the pipe beside it sends water up the pipe and out
  // of its spout at the top, into a well that lifts a platform. Without the stream it is all still.
  pump: {
    w: 46,
    h: 34,
    moves: 4,
    still: 3,
    base(p) {
      ground(p, 2, 30, 42);
      // The pipe from the floor up the middle and over to the right, its spout pointing down.
      p.rect(22, 6, 3, 24, C.slate);
      p.rect(22, 6, 16, 3, C.slate);
      p.rect(36, 9, 3, 2, C.steel);
      // The pump's house on the pipe, low down.
      p.rect(20, 20, 7, 6, C.steel);
      p.rect(21, 21, 5, 4, C.night);
      // The well under the spout, and the platform beside it.
      p.rect(33, 18, 1, 12, C.steel);
      p.rect(42, 18, 1, 12, C.steel);
      // The stream's gate, up on the left.
      p.rect(4, 3, 8, 2, C.steel);
    },
    move(p, m) {
      const on = m > 0;
      // The stream from the gate onto the wheel, and on down.
      if (on) {
        p.rect(7, 5, 2, m === 1 ? 6 : 24, C.sky);
        p.rect(8, 5, 1, m === 1 ? 6 : 24, C.cyan);
      }
      // The wheel: its rim, and spokes turned a step with each move while water falls on it.
      p.spr(ROUND9, 4, 14, C.red);
      const turn = on ? m : 0;
      const spokes = [[[8, 15, 1, 7], [5, 18, 7, 1]], [[6, 16, 1, 1], [7, 17, 1, 1], [8, 18, 1, 1], [9, 19, 1, 1], [10, 20, 1, 1], [10, 16, 1, 1], [9, 17, 1, 1], [7, 19, 1, 1], [6, 20, 1, 1]]][turn % 2];
      for (const [x, y, w, h] of spokes) p.rect(x, y, w, h, C.orange);
      // A belt from the wheel to the pump, and the pump's window lit while it turns.
      p.rect(12, 18, 9, 1, C.silver);
      if (m >= 2) p.rect(22, 22, 3, 2, C.yellow);
      // Water up the pipe, along it, and out of the spout into the well, which rises.
      if (m >= 2) {
        p.rect(23, 9, 1, 20, C.sky);
        p.rect(24, 7, 13, 1, C.sky);
      }
      const well = [0, 0, 3, 9][m];
      if (m >= 3) p.rect(37, 11, 1, 18 - well, C.sky);
      if (well) p.rect(34, 30 - well, 8, well, C.blue);
      // The platform, as far up as the well is full.
      p.rect(44, 28 - well, 1, 2, C.yellow);
    },
  },
  // The dyes: a yellow tank and a blue one pour into one basin; the yellow and the blue lie side by side, and then are green; and the plate
  // a vessel wears when it wants green is over the basin. Yellow and blue make green, and the vessel that wants it takes nothing else.
  mix: {
    w: 46,
    h: 32,
    moves: 4,
    still: 3,
    base(p) {
      for (const [x, fill] of [[3, C.yellow], [33, C.blue]]) {
        p.rect(x, 2, 11, 1, C.steel);
        p.rect(x, 3, 1, 5, C.steel);
        p.rect(x + 10, 3, 1, 5, C.steel);
        p.rect(x + 1, 4, 9, 4, fill);
        p.rect(x, 8, 11, 1, C.steel);
      }
      // The basin, a bowl with a rim.
      p.rect(3, 24, 1, 5, C.steel);
      p.rect(42, 24, 1, 5, C.steel);
      p.rect(3, 29, 40, 1, C.steel);
    },
    move(p, m) {
      p.plate('green', 18, 11);
      if (m === 1) {
        p.rect(7, 9, 1, 12, C.yellow);
        p.rect(37, 9, 1, 12, C.sky);
        p.rect(7, 22, 3, 1, C.yellow);
        p.rect(36, 22, 3, 1, C.sky);
      }
      if (m === 2) {
        p.rect(4, 26, 19, 3, C.yellow);
        p.rect(23, 26, 19, 3, C.sky);
        p.rect(22, 25, 2, 4, LIQUID.green.body);
      }
      if (m === 3) {
        p.rect(4, 25, 38, 4, LIQUID.green.body);
        p.rect(4, 25, 38, 1, LIQUID.green.band);
      }
    },
  },
  // A block in a gap: a stream falls through a gap in a shelf and is lost; the figure flies into the gap and presses the key, the block is
  // set, and the stream stands on it and runs on along the shelf into the bucket.
  plug: {
    w: 46,
    h: 34,
    moves: 4,
    still: 3,
    base(p) {
      p.rect(18, 2, 14, 1, C.steel);
      p.rect(18, 3, 1, 6, C.steel);
      p.rect(31, 3, 1, 6, C.steel);
      p.rect(19, 5, 12, 4, C.yellow);
      // The shelf, with its gap, and the bucket at its end.
      p.rect(2, 22, 18, 3, C.steel);
      p.rect(2, 22, 18, 1, C.silver);
      p.rect(28, 22, 16, 3, C.steel);
      p.rect(28, 22, 16, 1, C.silver);
      p.rect(36, 26, 1, 7, C.steel);
      p.rect(43, 26, 1, 7, C.steel);
      p.rect(36, 32, 8, 1, C.steel);
    },
    move(p, m) {
      cap(p, 3, 3, ['.....', '.XXX.', '.XXX.', '.XXX.', '.....'], m === 2);
      if (m === 2) p.spr(FINGER, 6, 0);
      if (m < 2) {
        p.rect(24, 9, 2, 22, C.yellow);
        p.rect(23, 31, 4, 1, C.yellow);
      }
      if (m === 1) figure(p, 'fly', 21, 12);
      if (m === 2) {
        figure(p, 'fly', 21, 14);
        p.rect(20, 21, 8, 4, C.silver);
        p.rect(20, 22, 8, 3, C.slate);
      }
      if (m === 3) {
        p.rect(20, 21, 8, 4, C.silver);
        p.rect(20, 22, 8, 3, C.slate);
        p.rect(24, 9, 2, 11, C.yellow);
        p.rect(20, 20, 16, 1, C.yellow);
        p.rect(36, 20, 2, 12, C.yellow);
        p.rect(37, 28, 6, 4, C.yellow);
        p.spr(RIGHT, 30, 13);
      }
    },
  },
  // A lock and its float valve: a tank's stream falls down a pipe into the foot of a tall column and the water rises in it; in the glass beside it the
  // float's ball rises with the water, and when it is up at its mark the stream stops, and a figure floats on the water at the top.
  float: {
    w: 46,
    h: 34,
    moves: 4,
    still: 3,
    base(p) {
      // The tank's mouth at the top left, and the pipe from it down to the foot of the column.
      p.rect(2, 2, 9, 1, C.steel);
      p.rect(2, 3, 1, 3, C.steel);
      p.rect(10, 3, 1, 3, C.steel);
      p.rect(8, 8, 3, 1, C.slate);
      p.rect(10, 8, 1, 22, C.slate);
      p.rect(10, 29, 5, 1, C.slate);
      // The column, its floor and walls.
      p.rect(14, 3, 1, 28, C.steel);
      p.rect(28, 3, 1, 28, C.steel);
      p.rect(14, 30, 15, 1, C.steel);
      // The float's glass: a narrow one beside it, with its mark.
      p.rect(34, 6, 1, 25, C.steel);
      p.rect(41, 6, 1, 25, C.steel);
      p.rect(34, 30, 8, 1, C.steel);
      p.rect(33, 5, 10, 1, C.silver);
      p.rect(35, 9, 6, 1, C.yellow);
      // The line over, from the column to the glass.
      p.rect(29, 30, 5, 1, C.slate);
    },
    move(p, m) {
      const level = [0, 8, 16, 22][m];
      // The stream, while the ball is under its mark.
      if (m < 3) {
        p.rect(5, 6, 2, 3, C.sky);
        p.rect(5, 8, 2, 1, C.cyan);
      }
      if (m === 0) p.rect(10, 10, 1, 4, C.sky);
      if (m === 1 || m === 2) p.rect(10, 12, 1, 17, C.sky);
      if (level) p.rect(15, 30 - level, 13, level, C.blue);
      if (level) p.rect(35, 30 - level, 6, level, C.blue);
      // The ball rides the water in the glass, and shuts the mouth at the mark.
      p.rect(36, 27 - level, 4, 4, C.red);
      p.rect(37, 27 - level, 2, 1, C.orange);
      if (m === 3) {
        p.rect(36, 6, 4, 1, C.yellow);
        figure(p, 'fly', 18, 30 - level - 8);
      }
    },
  },
  // A tide: a column and its floor, and a tank's stream that never stops: the water rises, the ball rides to the top and the floor opens, the water
  // falls away through it, the floor shuts as the ball falls to the bottom, and it rises again.
  tide: {
    w: 46,
    h: 34,
    moves: 4,
    still: 3,
    base(p) {
      p.rect(2, 2, 9, 1, C.steel);
      p.rect(2, 3, 1, 3, C.steel);
      p.rect(10, 3, 1, 3, C.steel);
      p.rect(14, 3, 1, 28, C.steel);
      p.rect(28, 3, 1, 28, C.steel);
      p.rect(14, 30, 4, 1, C.steel);
      p.rect(24, 30, 5, 1, C.steel);
      p.rect(34, 6, 1, 25, C.steel);
      p.rect(41, 6, 1, 25, C.steel);
      p.rect(34, 30, 8, 1, C.steel);
      p.rect(33, 5, 10, 1, C.silver);
      p.rect(35, 9, 6, 1, C.yellow);
      p.rect(18, 33, 6, 1, C.slate);
    },
    move(p, m) {
      const level = [3, 21, 21, 3][m];
      // The stream falls all the while.
      p.rect(5, 6, 2, 3, C.sky);
      p.rect(10, 12, 1, 17, C.sky);
      // The floor between the two steel feet: shut at low water, open at high.
      if (m === 0 || m === 3) p.rect(18, 30, 6, 1, C.steel);
      if (m === 1 || m === 2) p.rect(18, 30, 6, 1, C.night);
      if (m === 2) p.rect(20, 31, 2, 3, C.sky);
      p.rect(15, 30 - level, 13, level, C.blue);
      p.rect(35, 30 - level, 6, level, C.blue);
      p.rect(36, 27 - level, 4, 4, C.red);
      p.rect(37, 27 - level, 2, 1, C.orange);
      if (m === 1 || m === 2) {
        p.rect(36, 6, 4, 1, C.yellow);
        figure(p, 'fly', 18, 30 - level - 8);
      }
      if (m === 3) figure(p, 'stand', 20, 22);
    },
  },
  // A pair of scales: water falls into the right pan, which sinks as it fills while the left one rises, and the door in the wall at the right
  // lifts with the pan: it is the needle. Level, the door stands half shut; a figure walks through it at the last move.
  scales: {
    w: 46,
    h: 34,
    moves: 4,
    still: 3,
    base(p) {
      ground(p, 2, 31, 42);
      // The post and the beam, the wall at the right, and the doorway in it.
      p.rect(22, 5, 3, 3, C.silver);
      p.rect(23, 8, 1, 23, C.steel);
      p.rect(5, 5, 36, 1, C.silver);
      p.rect(39, 8, 7, 23, C.slate);
      p.rect(40, 8, 1, 23, C.steel);
      p.rect(42, 19, 3, 12, C.night);
    },
    move(p, m) {
      const d = [0, 1, 3, 5][m];
      const pan = (x, y, water) => {
        p.rect(x + 4, 6, 1, y - 6, C.steel);
        p.rect(x, y, 9, 1, C.silver);
        p.rect(x, y, 1, 6, C.silver);
        p.rect(x + 8, y, 1, 6, C.silver);
        p.rect(x, y + 6, 9, 1, C.steel);
        if (water) {
          p.rect(x + 1, y + 6 - water, 7, water, C.blue);
          p.rect(x + 1, y + 6 - water, 7, 1, C.cyan);
        }
      };
      pan(6, 12 - d, 0);
      pan(28, 12 + d, [0, 2, 4, 5][m]);
      // The water falls from a pipe over the right pan until it is full.
      p.rect(30, 0, 5, 2, C.steel);
      if (m < 3) {
        p.rect(32, 2, 1, 10 + d - 2, C.sky);
        p.rect(32, 2, 1, 2, C.cyan);
      }
      // The door, lifted by as much as the pan has gone down; and the figure through it at the end.
      const lift = [3, 5, 8, 11][m];
      if (lift < 11) {
        p.rect(42, 19, 3, 11 - lift, C.steel);
        p.rect(42, 19, 3, 1, C.silver);
      }
      if (m === 3) figure(p, 'stand', 40, 23);
    },
  },
  // A vine grows where it is watered: a stream laid along the floor from a spout at the left runs to a shoot's foot, and the shoot grows
  // a leaf at a time while it runs, until the figure stands on the top one.
  vine: {
    w: 46,
    h: 34,
    moves: 4,
    still: 3,
    base(p) {
      ground(p, 2, 30, 42);
      // The spout, low at the side, and the drain under the shoot's foot.
      p.rect(2, 21, 7, 5, C.steel);
      p.rect(2, 21, 7, 1, C.silver);
      p.rect(2, 25, 7, 1, C.slate);
      p.rect(4, 26, 3, 1, C.sky);
      p.rect(27, 30, 7, 1, C.night);
    },
    move(p, m) {
      // The stream along the floor, a spark of foam running along it.
      p.rect(4, 27, 2, 3, C.sky);
      p.rect(6, 28, 21, 2, C.sky);
      p.rect(6 + ((m * 5) % 20), 28, 2, 1, C.white);
      // The shoot, a stem and its leaves, a tile of each every five pixels, right and left in turn.
      const h = [3, 8, 14, 20][m];
      p.rect(30, 30 - h, 2, h, C.green);
      for (let i = 1; i * 5 <= h; i++) {
        const left = i % 2 === 0;
        p.rect(left ? 26 : 32, 30 - i * 5, 4, 2, C.lime);
        p.rect(left ? 29 : 32, 30 - i * 5, 1, 2, C.green);
      }
      if (m === 3) figure(p, 'stand', 23, 2);
    },
  },
  // A lift: a tank pours into a well in the rock, and the platform in its shaft rises as the well fills, with the figure standing on it, to a ledge at the top.
  lift: {
    w: 46,
    h: 34,
    moves: 4,
    still: 3,
    base(p) {
      ground(p, 2, 31, 42);
      // The tank, the well under it, and the shaft the platform rises in, with the ledge at its top.
      p.rect(3, 1, 13, 1, C.steel);
      p.rect(3, 2, 1, 5, C.steel);
      p.rect(15, 2, 1, 5, C.steel);
      p.rect(4, 3, 11, 3, C.blue);
      p.rect(4, 3, 11, 1, C.cyan);
      p.rect(4, 14, 1, 17, C.steel);
      p.rect(15, 14, 1, 17, C.steel);
      p.rect(4, 30, 12, 1, C.steel);
      p.rect(27, 6, 1, 25, C.steel);
      p.rect(41, 12, 1, 19, C.steel);
      p.rect(41, 11, 4, 2, C.steel);
      p.rect(41, 11, 4, 1, C.silver);
      // A line of lamps from the well to the platform.
      trail(p, [[16, 24], [19, 24], [22, 24], [25, 24]], C.silver);
    },
    move(p, m) {
      const water = [0, 5, 10, 15][m];
      if (m < 3) p.rect(9, 6, 1, 8, C.sky);
      if (water) {
        p.rect(5, 30 - water, 10, water, C.blue);
        p.rect(5, 30 - water, 10, 1, C.cyan);
      }
      const up = [0, 6, 12, 19][m];
      p.rect(28, 29 - up, 12, 2, C.silver);
      p.rect(28, 30 - up, 12, 1, C.slate);
      figure(p, 'stand', 33, 21 - up);
    },
  },
  // A raft: the stream falls through a gap in the floor of a shaft and is lost; a block in the gap, and the water stands in the shaft and floats the raft
  // up, with the figure on it, to the ledge at the top.
  raft: {
    w: 46,
    h: 34,
    moves: 4,
    still: 3,
    base(p) {
      ground(p, 2, 31, 10);
      ground(p, 35, 31, 9);
      p.rect(12, 4, 1, 27, C.steel);
      p.rect(34, 4, 1, 27, C.steel);
      p.rect(12, 31, 7, 2, C.steel);
      p.rect(25, 31, 9, 2, C.steel);
      p.rect(12, 31, 7, 1, C.silver);
      p.rect(25, 31, 9, 1, C.silver);
      p.rect(35, 7, 9, 2, C.steel);
      p.rect(35, 7, 9, 1, C.silver);
      p.rect(19, 1, 6, 2, C.steel);
    },
    move(p, m) {
      // The stream, through the gap while it is open.
      if (m === 0) p.rect(21, 3, 2, 30, C.sky);
      else p.rect(21, 3, 2, 29 - [0, 2, 9, 16][m], C.sky);
      // The block in the gap, from the second move.
      if (m >= 1) {
        p.rect(19, 29, 6, 3, C.silver);
        p.rect(20, 30, 4, 1, C.slate);
      }
      const water = [0, 3, 10, 17][m];
      if (water) {
        p.rect(13, 31 - water, 21, water, C.blue);
        p.rect(13, 31 - water, 21, 1, C.cyan);
      }
      const up = [0, 2, 9, 19][m];
      p.rect(26, 28 - up, 8, 2, C.orange);
      figure(p, 'stand', 28, 20 - up);
    },
  },
  // A tipper: a tank pours into a bucket on a pivot, which tips when it is full and throws its water across a gap into a well; a throw at a time, the well fills.
  tipper: {
    w: 46,
    h: 34,
    moves: 4,
    still: 3,
    base(p) {
      ground(p, 2, 31, 14);
      p.rect(4, 1, 11, 1, C.steel);
      p.rect(4, 2, 1, 4, C.steel);
      p.rect(14, 2, 1, 4, C.steel);
      p.rect(5, 3, 9, 3, C.blue);
      p.rect(5, 3, 9, 1, C.cyan);
      p.rect(16, 28, 3, 4, C.steel);
      p.rect(28, 22, 1, 10, C.steel);
      p.rect(42, 22, 1, 10, C.steel);
      p.rect(28, 31, 15, 1, C.steel);
    },
    move(p, m) {
      // The bucket upright and filling, then tipped over its pivot, then upright again.
      if (m === 2) {
        for (let k = 0; k < 8; k++) {
          p.rect(15 + k, 23 - k, 1, 2, C.silver);
          p.rect(10 + k, 27 - Math.floor(k / 2), 1, 1, C.silver);
        }
        trail(p, [[20, 22], [23, 20], [26, 20], [29, 22], [32, 25]], C.sky);
      } else {
        p.rect(7, 20, 1, 9, C.silver);
        p.rect(15, 20, 1, 9, C.silver);
        p.rect(7, 28, 9, 1, C.silver);
        const full = [3, 8, 0, 2][m];
        if (full) {
          p.rect(8, 28 - full, 7, full, C.blue);
          p.rect(8, 28 - full, 7, 1, C.cyan);
        }
        if (m < 2) p.rect(9, 6, 1, 14 - full, C.sky);
      }
      const well = [0, 0, 2, 6][m];
      if (well) {
        p.rect(29, 31 - well, 13, well, C.blue);
        p.rect(29, 31 - well, 13, 1, C.cyan);
      }
    },
  },
  // A treadle: a plate in the floor, and the figure steps onto it; the plate goes down, its lamp turns green, and the board across the shaft at the
  // right lifts and lets the water standing on it fall onto a wheel, which turns.
  treadle: {
    w: 46,
    h: 34,
    moves: 4,
    still: 3,
    base(p) {
      ground(p, 2, 31, 42);
      // The shaft with the board's guides, and the wheel's foot.
      p.rect(30, 3, 1, 24, C.silver);
      p.rect(40, 3, 1, 24, C.silver);
      p.rect(30, 27, 11, 1, C.steel);
      // The wire from the plate to the board's post.
      p.rect(20, 28, 20, 1, C.steel);
    },
    move(p, m) {
      const down = m >= 1;
      // The plate, up and then down, and its lamp.
      p.rect(5, down ? 30 : 29, 14, 2, down ? C.slate : C.silver);
      p.rect(5, down ? 30 : 29, 14, 1, down ? C.steel : C.white);
      p.rect(21, 27, 2, 2, down ? C.lime : C.red);
      // The board, and what it holds back: water standing on it until it lifts, then falling.
      const board = [14, 14, 10, 6][m];
      p.rect(31, board, 9, 2, C.silver);
      p.rect(31, board + 1, 9, 1, C.steel);
      if (m < 2) {
        p.rect(31, 5, 9, 9, C.blue);
        p.rect(31, 5, 9, 1, C.cyan);
      } else {
        p.rect(34, 8, 3, 19, C.sky);
        p.rect(34, 8, 3, 1, C.cyan);
        p.rect(31, 5, 9, 3, C.blue);
      }
      // The wheel in the shaft's foot, turning once the water falls on it.
      p.rect(33, 21, 5, 5, C.night);
      p.rect(34, 20, 3, 7, m === 3 ? C.silver : C.steel);
      p.rect(32, 22, 7, 3, m === 3 ? C.silver : C.steel);
      if (m === 3) trail(p, [[33, 20], [38, 20], [33, 26], [38, 26]], C.sky);
      // The figure: beside the plate, then on it. An arrow down over it asks for the step.
      if (m === 0) p.spr(DOWN, 9, 15);
      figure(p, 'stand', m === 0 ? 3 : 9, down ? 22 : 23);
    },
  },
  // A crate: shoved along the floor by the figure from the right, onto a plate, which goes down and lifts the board across the doorway at the far right,
  // where the figure then goes through. The door shuts as soon as the plate lets go, so a figure that stood on the plate would be too late.
  crate: {
    w: 46,
    h: 34,
    moves: 4,
    still: 3,
    base(p) {
      ground(p, 2, 31, 42);
      // The wall at the right and the doorway in it.
      p.rect(38, 5, 8, 26, C.slate);
      p.rect(38, 5, 1, 26, C.steel);
      p.rect(40, 17, 6, 14, C.night);
    },
    move(p, m) {
      const down = m >= 2;
      p.rect(5, down ? 30 : 29, 14, 2, down ? C.slate : C.silver);
      p.rect(5, down ? 30 : 29, 14, 1, down ? C.steel : C.white);
      p.rect(21, 27, 2, 2, down ? C.lime : C.red);
      // The crate, planks and a cross, pushed left; the figure behind it.
      const cx = [22, 17, 9, 9][m];
      p.rect(cx, down ? 23 : 22, 12, 8, C.orange);
      p.rect(cx, down ? 23 : 22, 12, 1, C.yellow);
      p.rect(cx, down ? 30 : 29, 12, 1, C.red);
      p.rect(cx + 5, down ? 24 : 23, 2, 6, C.red);
      figure(p, 'stand', m === 3 ? 31 : cx + 14, 23, m !== 3);
      if (m === 3) trail(p, [[26, 26], [24, 26]], C.steel);
      // The board over the doorway: down while the plate is up, lifted once the crate lies on it.
      const lift = down ? 9 : 0;
      p.rect(40, 17, 6, 14 - lift, C.steel);
      p.rect(40, 17, 6, 1, C.silver);
    },
  },
  // <lessons>
  // A bucket: the stream falls into it, it fills and sinks on its rope over the pulleys, and the gate at the rope's other end is hauled up, and the
  // figure walks through.
  bucket: {
    w: 46,
    h: 34,
    moves: 4,
    still: 3,
    base(p) {
      ground(p, 2, 31, 42);
      // The spout the stream comes from, and the beam the pulleys hang from.
      p.rect(3, 1, 8, 2, C.steel);
      p.rect(14, 1, 25, 1, C.steel);
      // The pulleys, and the rope over the top of both.
      p.spr(PULLEY, 14, 3, { X: C.silver, W: C.white });
      p.spr(PULLEY, 34, 3, { X: C.silver, W: C.white });
      p.rect(16, 3, 19, 1, C.orange);
      // The gate's posts and the lintel over its way.
      p.rect(33, 8, 1, 23, C.steel);
      p.rect(42, 8, 1, 23, C.steel);
    },
    move(p, m) {
      const sink = [0, 0, 5, 9][m];
      const top = 12 + sink;
      const fill = [1, 4, 6, 6][m];
      // The stream, down into the bucket until it is full and has sunk.
      if (m < 3) fall(p, 6, 3, top + 7 - fill, 2);
      // The bucket, staves bound by a hoop, and the water in it.
      p.rect(3, top, 1, 8, C.silver);
      p.rect(14, top, 1, 8, C.silver);
      p.rect(3, top + 7, 12, 1, C.silver);
      p.rect(3, top + 3, 12, 1, C.steel);
      pool(p, 4, top + 7 - fill, 10, fill);
      // The rope from the left pulley to the bucket, and from the right one to the gate.
      p.rect(14, 5, 1, top - 5, C.orange);
      const rise = [0, 0, 5, 9][m];
      const gate = 17 - rise;
      p.rect(38, 5, 1, gate - 5, C.orange);
      // The gate: bars, a cross-bar and a bright lintel edge, hung from the rope.
      for (let x = 34; x < 42; x += 2) p.rect(x, gate, 1, 14, C.silver);
      p.rect(34, gate + 2, 8, 1, C.steel);
      p.rect(34, gate, 8, 1, C.silver);
      if (m === 3) {
        figure(p, 'stand', 35, 23);
        trail(p, [[29, 25], [27, 25], [30, 28], [28, 28]], C.steel);
      } else figure(p, 'stand', [20, 20, 24][m], 23);
    },
  },
  // A waterwheel: a stream falls onto it, it turns (its spokes and the dot on its rim go round), and the door its shaft winds comes up.
  wheel: {
    w: 46,
    h: 34,
    moves: 4,
    still: 3,
    base(p) {
      ground(p, 2, 31, 42);
      p.rect(9, 1, 11, 2, C.steel);
      // The wheel's stand, and the door's posts and lintel.
      p.rect(13, 25, 2, 6, C.steel);
      p.rect(11, 29, 6, 2, C.steel);
      p.rect(30, 6, 1, 25, C.steel);
      p.rect(41, 6, 1, 25, C.steel);
      p.rect(30, 5, 12, 2, C.steel);
      p.rect(30, 5, 12, 1, C.silver);
    },
    move(p, m) {
      fall(p, 13, 3, 14, 3);
      // The spray either side of the wheel and the water falling off it.
      p.rect(9, 11, 1, 1, C.sky);
      p.rect(18, 11, 1, 1, C.sky);
      p.rect(8, 22, 1, 7, C.sky);
      p.rect(20, 22, 1, 7, C.sky);
      // The wheel, a turn of an eighth a move once the water is on it.
      const t = m;
      p.spr(ROUND11, 9, 14, C.red);
      const spokes = t % 2 ? [[10, 15], [11, 16], [12, 17], [13, 18], [15, 20], [16, 21], [17, 22], [18, 23], [18, 15], [17, 16], [16, 17], [15, 18], [13, 20], [12, 21], [11, 22], [10, 23]] : [[14, 15, 1, 9], [10, 19, 9, 1]];
      if (t % 2) trail(p, spokes, C.orange);
      else for (const [x, y, w, h] of spokes) p.rect(x, y, w, h, C.orange);
      p.rect(14, 19, 1, 1, C.white);
      const dot = [[14, 14], [18, 16], [19, 19], [18, 22]][t];
      p.rect(dot[0], dot[1], 2, 2, C.yellow);
      // The shaft to the winder at the door, its marks moving along it with the turn.
      for (let x = 21 + (t % 2); x < 29; x += 2) p.rect(x, 19, 1, 1, C.silver);
      p.rect(27, 15, 3, 9, C.steel);
      p.rect(28, 17, 1, 5, m > 0 ? C.yellow : C.night);
      // The door, wound up into its lintel as far as the winder has turned.
      const open = [0, 0, 11, 19][m];
      for (let x = 31; x < 41; x += 2) p.rect(x, 7, 1, 24 - open, C.silver);
      p.rect(31, 7, 10, 1, C.steel);
      p.rect(31, 6 + 24 - open, 10, 1, C.steel);
    },
  },
  // Gems: the figure flies up to one and takes it, in a burst; beside it a golden one, bigger, in the warm colours and set about with sparks.
  gem: {
    w: 46,
    h: 34,
    moves: 4,
    still: 3,
    base(p) {
      ground(p, 2, 28, 14);
    },
    move(p, m) {
      if (m < 2) p.spr(GEM, 24, 9, GEM_KEY);
      if (m === 2) p.spr(BURST, 24, 8);
      // The golden gem, with sparks that keep going round it.
      p.spr(GOLD, 32, 9, GOLD_KEY);
      const sparks = [[[31, 8], [42, 16]], [[42, 9], [31, 17]], [[31, 18], [42, 8]], [[42, 17], [31, 9]]][m];
      for (const [x, y] of sparks) p.spr(SPARK, x - 1, y - 1, KEY);
      if (m === 0) {
        figure(p, 'stand', 4, 20);
        trail(p, [[13, 17], [15, 14], [18, 12], [21, 11]], C.steel);
      }
      if (m === 1) {
        figure(p, 'fly', 11, 12);
        trail(p, [[13, 22], [12, 24], [11, 26]], C.steel);
      }
      if (m >= 2) figure(p, 'fly', 17, 8);
      // What it is worth: the gem counted, in the corner.
      if (m === 3) {
        p.spr(GEM, 3, 3, GEM_KEY);
        p.rect(11, 5, 4, 1, C.white);
        p.rect(12, 4, 1, 3, C.white);
      }
    },
  },
  // The way out: a doorway with the lettering over it the game puts there, walked to and gone through.
  exit: {
    w: 46,
    h: 34,
    moves: 4,
    still: 3,
    base(p) {
      ground(p, 2, 29, 42);
      // EXIT, as the game letters it over the doorway, in lime.
      const word = [['XXX', 'X..', 'XXX', 'X..', 'XXX'], ['X.X', 'X.X', '.X.', 'X.X', 'X.X'], ['XXX', '.X.', '.X.', '.X.', 'XXX'], ['XXX', '.X.', '.X.', '.X.', '.X.']];
      word.forEach((g, i) => p.spr(g, 28 + i * 4, 3, { X: C.lime }));
    },
    move(p, m) {
      // The doorway: green, its dark inside, its top edge lit; and blazing once it is gone through.
      p.rect(27, 10, 16, 19, C.green);
      p.rect(30, 13, 10, 16, m === 3 ? C.green : C.night);
      p.rect(27, 10, 16, 1, C.lime);
      if (m === 3) {
        p.rect(31, 14, 8, 14, C.lime);
        trail(p, [[33, 16], [37, 18], [35, 21], [32, 24], [38, 25], [34, 27]], C.white);
        trail(p, [[25, 12], [25, 19], [45, 14], [44, 22]], C.lime);
      }
      if (m === 0) {
        figure(p, 'stand', 4, 21);
        p.spr(RIGHT, 14, 23);
      }
      if (m === 1) {
        figure(p, 'stand', 17, 21);
        trail(p, [[12, 23], [10, 23], [13, 26], [11, 26]], C.steel);
      }
      if (m === 2) figure(p, 'stand', 31, 21);
    },
  },
  // A gift: it waits on its plinth, the figure flies to it and touches it, and it is theirs; and now they fly higher than they did.
  gift: {
    w: 46,
    h: 34,
    moves: 4,
    still: 3,
    base(p) {
      ground(p, 2, 31, 42);
      // The plinth, a cap of plate on a riveted column.
      p.spr(PLINTH, 29, 23, GIFT_KEY);
    },
    move(p, m) {
      if (m < 2) p.spr(TWIN, 31, 12 + m, GIFT_KEY);
      if (m === 0) figure(p, 'stand', 8, 23);
      if (m === 1) {
        figure(p, 'fly', 21, 15);
        trail(p, [[11, 22], [13, 20], [16, 18], [19, 16]], C.steel);
      }
      if (m === 2) {
        p.spr(BURST, 30, 11);
        figure(p, 'fly', 21, 15);
      }
      if (m === 3) {
        // Where they got to before is marked, and they are over it, on a longer flame.
        for (let x = 5; x < 30; x += 2) p.rect(x, 15, 1, 1, C.steel);
        figure(p, 'fly', 12, 2);
        p.spr(UP, 24, 4);
        p.spr(TWIN, 36, 4, GIFT_KEY);
      }
    },
  },
  // A flap: the fall lands on its plate and is sent left; the lever is thrown, the flap swings over, and the fall goes right.
  flap: {
    w: 46,
    h: 34,
    moves: 4,
    still: 3,
    base(p) {
      ground(p, 2, 31, 42);
      p.rect(18, 1, 9, 2, C.steel);
      // The two basins the fall may go to, and the lever's footing between them.
      for (const x of [2, 32]) {
        p.rect(x, 24, 1, 7, C.steel);
        p.rect(x + 11, 24, 1, 7, C.steel);
      }
      p.rect(24, 28, 6, 3, C.slate);
    },
    move(p, m) {
      const water = (x, h) => h && pool(p, x + 1, 30 - h, 10, h);
      water(2, [3, 6, 6, 6][m]);
      water(32, [0, 0, 2, 6][m]);
      // The lever, over from left to right, and the lamps along its wire to the flap's hinge.
      const lean = [-1, 0, 1, 1][m];
      for (let i = 0; i < 6; i++) p.rect(26 + lean * Math.floor((i + 1) / 2), 27 - i, 1, 1, C.steel);
      p.rect(25 + lean * 3, 21, 2, 2, m >= 2 ? C.lime : C.red);
      trail(p, [[29, 24], [30, 21], [30, 18], [29, 15], [27, 12], [25, 10]], m >= 2 ? C.lime : C.steel);
      // The stream onto the hinge, and the plate hung from it: left, hanging, then right.
      fall(p, 21, 3, 9, 2);
      const plate = (dir) => {
        for (let k = 0; k < 11; k++) {
          p.rect(22 + dir * k, 10 + Math.floor(k * 0.55), 1, 2, C.silver);
          p.rect(22 + dir * k, 11 + Math.floor(k * 0.55), 1, 1, C.steel);
          if (k) p.rect(22 + dir * k, 9 + Math.floor(k * 0.55), 1, 1, C.sky);
        }
        p.rect(22 + dir * 10, 15, 1, 1, C.yellow);
      };
      if (m === 1) {
        p.rect(21, 10, 2, 10, C.silver);
        p.rect(21, 18, 2, 2, C.yellow);
        trail(p, [[20, 21], [24, 22]], C.sky);
      } else plate(m === 0 ? -1 : 1);
      p.rect(21, 8, 3, 3, C.white);
      p.rect(22, 9, 1, 1, C.steel);
      // The fall off the plate's tip, into the basin it is sent to.
      if (m === 0) fall(p, 11, 15, 30 - 3, 2);
      if (m === 2) fall(p, 32, 15, 30 - 2, 2);
      if (m === 3) fall(p, 32, 15, 30 - 6, 2);
      figure(p, 'stand', [15, 17, 18, 18][m], 23);
    },
  },
  // Plates: three vessels, each wearing the plate of the one liquid it wants, and one liquid at a time falling; only the vessel whose plate is that
  // liquid's takes it, and the others let it splash off.
  wants: {
    w: 46,
    h: 34,
    moves: 4,
    still: 3,
    base(p) {
      WANTS.forEach((w, i) => {
        const x = 2 + i * 15;
        p.rect(x + 3, 1, 6, 2, C.steel);
        p.rect(x, 12, 1, 10, C.silver);
        p.rect(x + 11, 12, 1, 10, C.silver);
        p.rect(x, 21, 12, 1, C.silver);
        p.plate(w, x + 1, 23);
      });
    },
    move(p, m) {
      WANTS.forEach((w, i) => {
        const x = 2 + i * 15;
        const liquid = LIQUID[w];
        // What is in it by now: its own, once it has fallen, and all of them together in the last move.
        const fill = m === 3 ? 8 : i < m ? 4 : i === m ? 4 : 0;
        if (m === 3 || i <= m) {
          p.rect(x + 1, 21 - fill, 10, fill, liquid.deep);
          p.rect(x + 1, 21 - fill, 10, 1, liquid.band);
        }
        // The liquid that is falling: onto every vessel, taken by the one that wants it, thrown off by the others.
        const falling = m === 3 ? w : WANTS[m];
        const mine = falling === w;
        if (m < 3 || mine) {
          const to = mine ? 21 - fill : 11;
          p.rect(x + 5, 3, 2, to - 3, LIQUID[falling].body);
          if (!mine) {
            p.rect(x + 2, 10, 1, 1, LIQUID[falling].body);
            p.rect(x + 9, 10, 1, 1, LIQUID[falling].body);
            p.rect(x + 1, 8, 1, 1, LIQUID[falling].body);
            p.rect(x + 10, 8, 1, 1, LIQUID[falling].body);
          }
        }
      });
    },
  },
  // A bonus level's jar: one tankful falls, some of it into a funnel and the glass jar under it and the rest past it and away, and the jar's level,
  // and the gauge's beside it, rise to the share that was caught.
  jar: {
    w: 46,
    h: 34,
    moves: 4,
    still: 3,
    base(p) {
      ground(p, 2, 31, 42);
      // The tank, its mouth in the floor of it.
      p.rect(2, 1, 20, 1, C.steel);
      p.rect(2, 1, 1, 6, C.steel);
      p.rect(21, 1, 1, 6, C.steel);
      p.rect(2, 6, 7, 1, C.steel);
      p.rect(19, 6, 3, 1, C.steel);
      // The funnel, stepped metal, and the jar, glass in a frame.
      p.rect(3, 12, 12, 1, C.silver);
      for (let i = 0; i < 4; i++) {
        p.rect(4 + i, 13 + i, 2, 1, C.steel);
        p.rect(12 - i, 13 + i, 2, 1, C.steel);
      }
      p.rect(7, 16, 1, 2, C.steel);
      p.rect(10, 16, 1, 2, C.steel);
      p.rect(5, 18, 1, 13, C.silver);
      p.rect(12, 18, 1, 13, C.silver);
      p.rect(5, 30, 8, 1, C.silver);
      p.rect(6, 19, 1, 6, C.white);
      // The drain the rest runs away to.
      p.rect(26, 30, 5, 2, C.night);
      // The gauge: a staff with its marks, a dark channel the share fills.
      p.rect(34, 5, 7, 26, C.slate);
      p.rect(35, 6, 5, 24, C.night);
      for (let y = 6; y < 30; y += 6) p.rect(41, y, 3, 1, y === 6 ? C.red : C.silver);
    },
    move(p, m) {
      const tank = [4, 3, 1, 0][m];
      if (tank) pool(p, 3, 6 - tank, 18, tank);
      // The tankful falling: part into the funnel, and part past it down to the floor and along it to the drain.
      if (m < 3) {
        fall(p, 9, 7, 12, 10);
        trail(p, [[14, 10], [20, 11], [15, 9]], C.sky);
        p.rect(15, 12, 4, 18, C.sky);
        p.rect(18, 12, 1, 18, C.cyan);
      }
      p.rect(19, 29, 7, 2, C.sky);
      if (m === 3) p.rect(15, 29, 11, 2, C.sky);
      // The jar and the gauge fill together.
      const jar = [0, 4, 8, 9][m];
      if (jar) {
        p.rect(6, 29 - jar, 6, jar + 1, C.blue);
        p.rect(6, 29 - jar, 6, 1, C.cyan);
        p.rect(7, 15, 3, 3, C.sky);
      }
      const share = jar * 2;
      if (share) {
        p.rect(35, 30 - share, 5, share, C.yellow);
        p.rect(35, 30 - share, 5, 1, C.white);
      }
    },
  },
  // </lessons>
  down: downBy('keys', burning),
  downPad: downBy('pad', burning),
  downThumbs: downBy('thumbs', burning),
  // A block set in a gap: the control for it on the left as it is worked, and on the right the figure going into the gap
  // in a shelf that a stream falls through, the block set there, and the stream held on it and sent along the shelf into
  // a bucket. Drawn three ways, as the down burn is, and one size with it.
  block: blockBy('keys'),
  blockPad: blockBy('pad'),
  blockThumbs: blockBy('thumbs'),
  // The dive: the figure afloat in water, then the control for down as bound pressed, the flame lit
  // over the pack, and the figure going down under the water, deeper with each move. Drawn three
  // ways, as the down burn is, and one size with it.
  dive: downBy('keys', diving),
  divePad: downBy('pad', diving),
  diveThumbs: downBy('thumbs', diving),
};

// Ice as weight, on the scales' plaque: a slab of ice in the left pan holds it down against the water in the right, and the door, which is the needle,
// stands shut; the slab melts and the water of it drips out of the pan, the pans come level, the right one sinks as the left rises, and the door lifts, and the
// figure walks through it at the last move.
PICTURES.weight = {
  ...PICTURES.scales,
  move(p, m) {
    const d = [-4, -3, 0, 5][m];
    const pan = (x, y, fill, colour, top) => {
      p.rect(x + 4, 6, 1, y - 6, C.steel);
      p.rect(x, y, 9, 1, C.silver);
      p.rect(x, y, 1, 6, C.silver);
      p.rect(x + 8, y, 1, 6, C.silver);
      p.rect(x, y + 6, 9, 1, C.steel);
      if (fill) {
        p.rect(x + 1, y + 6 - fill, 7, fill, colour);
        p.rect(x + 1, y + 6 - fill, 7, 1, top);
      }
    };
    // The left pan is down while the slab is whole, and rises as it goes; the slab, then the water of it dripping from the pan's floor.
    pan(6, 12 - d, [4, 3, 0, 0][m], C.rime, C.white);
    pan(28, 12 + d, 3, C.blue, C.cyan);
    if (m === 1) p.rect(10, 20 - d, 1, 3, C.sky);
    if (m === 2) {
      p.rect(10, 19, 1, 5, C.sky);
      p.rect(9, 24, 3, 1, C.sky);
    }
    // The door lifts with the right pan; the figure walks through it at the end.
    const lift = [2, 3, 5, 11][m];
    if (lift < 11) {
      p.rect(42, 19, 3, 11 - lift, C.steel);
      p.rect(42, 19, 3, 1, C.silver);
    }
    if (m === 3) figure(p, 'stand', 40, 23);
  },
};

// The control for down on the left of a picture, as it is worked: a key cap, a pad's d-pad, or the
// round button. Pressed from move 1 on.
const DOWN_CONTROL = {
  keys(p, m, caps) {
    cap(p, 6, 14, capOf(caps, 'down'), m > 0);
    if (m > 0) p.spr(FINGER, 9, 10);
  },
  pad(p, m, caps) {
    // The pad's body, and its d-pad with the down arm lit while it is pressed, carrying what it
    // was handed under it.
    p.rect(2, 7, 18, 20, C.slate);
    p.rect(2, 7, 18, 1, C.steel);
    p.rect(9, 9, 3, 13, C.night);
    p.rect(5, 13, 11, 3, C.night);
    p.rect(9, 18, 3, 4, m > 0 ? C.yellow : C.night);
    p.spr(capOf(caps, 'down'), 8, 23, m > 0 ? C.yellow : C.silver);
    if (m > 0) p.spr(FINGER, 9, 14);
  },
  thumbs(p, m) {
    round(p, ROUND11, 4, 10, TRI_DOWN, m > 0);
    if (m > 0) p.spr(THUMB, 6, 22);
  },
};

// A picture of a lesson of the down control: the control on the left as it is worked, and the
// figure on the right doing what it does (`doing(p, m)`), in four moves, resting on the third.
function downBy(way, doing) {
  return {
    w: 46,
    h: 34,
    moves: 4,
    still: 2,
    controls: true,
    base() {},
    move(p, m, caps) {
      DOWN_CONTROL[way](p, m, caps);
      doing(p, m);
    },
  };
}

// The control for placing a block on the left of a picture, as it is worked: a key cap, the pad's X (its face carries what it
// was handed) or the round button carrying a block. Pressed from move 1 on.
const BLOCK_ROUND = ['XXX', 'X.X', 'XXX'];
const BLOCK_CONTROL = {
  keys(p, m, caps) {
    cap(p, 6, 14, capOf(caps, 'place'), m > 0);
    if (m > 0) p.spr(FINGER, 9, 10);
  },
  pad(p, m, caps) {
    // The pad's body, its d-pad on the left, and its X on the right, lit while it is pressed.
    p.rect(2, 7, 18, 20, C.slate);
    p.rect(2, 7, 18, 1, C.steel);
    p.rect(5, 15, 7, 3, C.night);
    p.rect(7, 13, 3, 7, C.night);
    p.rect(13, 14, 5, 5, m > 0 ? C.yellow : C.night);
    p.spr(capOf(caps, 'place'), 13, 14, m > 0 ? C.night : C.silver);
    if (m > 0) p.spr(FINGER, 13, 10);
  },
  thumbs(p, m) {
    round(p, ROUND11, 4, 10, BLOCK_ROUND, m > 0);
    if (m > 0) p.spr(THUMB, 6, 22);
  },
};

// A picture of the lesson of the block: the control on the left as it is worked, and on the right a shelf with a gap in it and a
// stream falling through the gap (move 0), the figure flying into the gap and the control pressed (1), the block set there and the
// figure gone, the stream held on it and running along the shelf (2), and the water falling into a bucket (3), where it rests.
function blockBy(way) {
  return {
    w: 46,
    h: 34,
    moves: 4,
    still: 3,
    controls: true,
    base() {},
    move(p, m, caps) {
      BLOCK_CONTROL[way](p, m, caps);
      // The shelf, with its gap, and the spout the stream falls from.
      for (const [x, w] of [[24, 8], [38, 6]]) {
        p.rect(x, 16, w, 1, C.green);
        p.rect(x, 17, w, 2, C.steel);
      }
      p.rect(31, 0, 8, 3, C.steel);
      const stream = (y0, y1, x = 34) => {
        p.rect(x, y0, 2, y1 - y0, C.sky);
        p.rect(x + 1, y0, 1, y1 - y0, C.cyan);
      };
      if (m < 2) stream(3, 34);
      if (m === 0) figure(p, 'stand', 26, 8);
      if (m === 1) figure(p, 'fly', 32, 13);
      if (m >= 2) {
        // The block in the gap: planks.
        p.rect(32, 15, 6, 4, C.orange);
        p.rect(32, 17, 6, 1, C.red);
        stream(3, 15);
        p.rect(38, 15, 5, 1, C.sky);
        figure(p, 'stand', 26, 8);
      }
      if (m === 3) {
        p.rect(43, 15, 1, 13, C.sky);
        p.rect(40, 28, 5, 6, C.red);
        p.rect(41, 29, 3, 4, C.blue);
        p.rect(41, 29, 3, 1, C.cyan);
      }
    },
  };
}

// The figure on the right of a picture of the dive, doing it: move 0 floats with its feet a little
// under the surface; 1 lights the flame over the pack and goes under; 2 and 3 are down through the
// water, the bubbles it leaves rising behind it, towards the floor.
function diving(p, m) {
  const surface = 10;
  const floor = 31;
  // The water from the picture's middle to its rim, its floor, and an arrow down in it.
  p.rect(22, surface, 22, floor - surface, C.blue);
  p.rect(22, surface, 22, 1, C.cyan);
  p.rect(22, floor, 22, 2, C.steel);
  p.spr(DOWN, 39, 16);
  const y = [4, 9, 15, 21][m];
  figure(p, 'stand', 30, y);
  if (m > 0) p.spr(FLAME_UP, 30, y - 2, KEY);
  // Where it went in, the surface broken; and the bubbles it leaves, rising behind it.
  if (m > 0) trail(p, [[28, surface], [37, surface]], C.white);
  const bubbles = [[], [], [[34, 11], [32, 13]], [[33, 12], [34, 15], [32, 18]]][m];
  trail(p, bubbles, C.white);
}

// The figure on the right of a picture of the down burn, doing it: move 0 stands on whole ice, 1
// lights the flame and the ice under its feet begins to go, 2 is down into it, 3 is through.
function burning(p, m) {
  const top = 20;
  // The slab, and the hole the burn has made in it, a tile wider than the figure each side.
  p.rect(22, top, 22, 12, C.blue);
  p.rect(23, top + 1, 20, 10, C.cyan);
  p.rect(23, top, 20, 1, C.white);
  p.rect(41, top + 2, 1, 7, C.sky);
  const deep = [0, 2, 6, 12][m];
  if (deep) p.rect(28, top, 11, deep, C.night);
  const y = [12, 14, 18, 23][m];
  figure(p, 'stand', 30, y);
  if (m > 0) p.spr(FLAME_UP, 30, y - 2, KEY);
  // Meltwater dripping from the hole.
  if (m >= 2) p.rect(29, top + deep - 1, 1, 1, C.sky);
  if (m === 3) [[30, 33], [35, 33], [37, 32]].forEach(([x, dy]) => p.rect(x, dy, 1, 1, C.sky));
}

// Which picture a mural shows. The controls are shown as the player works them: as the drawing is
// handed (`view.controls.show`), or, handed nothing, the round buttons on a screen that is touched
// and the keys otherwise. Whether the screen is touched is asked as `src/input.js` asks it, of the
// pointer, so that the picture and the buttons agree.
const touched = () => globalThis.matchMedia?.('(pointer: coarse)')?.matches === true;
// A lesson that shows a control is drawn three ways, one for each way of working the controls.
const WAYS = {
  controls: { keys: 'keys', pad: 'pad', thumbs: 'thumbs' },
  down: { keys: 'down', pad: 'downPad', thumbs: 'downThumbs' },
  dive: { keys: 'dive', pad: 'divePad', thumbs: 'diveThumbs' },
  block: { keys: 'block', pad: 'blockPad', thumbs: 'blockThumbs' },
};
const pictureOf = (m, touch, shown) => {
  const ways = WAYS[m.show];
  return PICTURES[ways ? (ways[shown] ?? (touch ? ways.thumbs : ways.keys)) : m.show] ?? null;
};

// Whether a mural's lesson still matters: until the part it names has worked, or always.
const matters = (m, game) => !m.until || !(game.byId?.[m.until]?.out > 0);

// The plaque: a dark plate with a rim and a rivet at each corner, and a shadow under it.
function plaque(p, w, h) {
  p.rect(1, 1, w, h, C.pitch);
  p.rect(0, 0, w, h, C.night);
  p.rect(0, 0, w, 1, C.slate);
  p.rect(0, h - 1, w, 1, C.slate);
  p.rect(0, 0, 1, h, C.slate);
  p.rect(w - 1, 0, 1, h, C.slate);
  for (const [x, y] of [[1, 1], [w - 2, 1], [1, h - 2], [w - 2, h - 2]]) p.rect(x, y, 1, 1, C.steel);
}

// What the help screen draws a lesson with (`drawLesson` in src/pictures/guide.js): the pen, the plaque, which picture a name and a way of working the
// controls give, the rows of the lessons that are shown three ways, and the picture's numbers.
export { pen, plaque, pictureOf, WAYS, PICTURE };

export default {
  knobs: { picture: PICTURE },
  // Behind everything else on the wall: it is painted on it.
  depth: -10,
  // The plaque and what of its picture never moves, painted onto the wall once. What it gives
  // back is kept for it, and says which way the controls are shown.
  paint(art, m) {
    const touch = touched();
    const pic = pictureOf(m, touch);
    if (!pic) return { touch };
    const p = pen(art.back, Math.round(m.x), Math.round(m.y));
    plaque(p, pic.w, pic.h);
    pic.base(p);
    return { touch };
  },
  // What moves in it, each frame: its moves played by the picture's clock while it matters, so
  // that it plays on the title too, and its resting move otherwise.
  back(ctx, m, game, view) {
    const pic = pictureOf(m, view.own?.touch === true, view.controls?.show);
    if (!pic || !seen(view, m.x, m.y, pic.w, pic.h)) return;
    const p = pen(ctx, Math.round(m.x), Math.round(m.y));
    const lit = matters(m, game);
    pic.move(p, lit ? Math.floor((view.clock ?? 0) * PICTURE.muralRate) % pic.moves : pic.still, view.controls?.caps);
    if (lit) {
      p.rect(0, 0, pic.w, 1, C.steel);
      p.rect(0, pic.h - 1, pic.w, 1, C.steel);
      p.rect(0, 1, 1, pic.h - 2, C.steel);
      p.rect(pic.w - 1, 1, 1, pic.h - 2, C.steel);
    }
  },
  // No chain hangs over it and no mushroom grows in front of it.
  keep(m) {
    const pic = pictureOf(m, false) ?? { w: 0, h: 0 };
    const box = { x: m.x - 4, y: m.y - 4, w: pic.w + 8, h: pic.h + 8 };
    return { chains: [box], mushrooms: [box, around(m.x + pic.w / 2, m.y + pic.h + 8, pic.w / 2 + 8)] };
  },
};
