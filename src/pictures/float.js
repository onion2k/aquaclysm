// What is seen of a float valve: a cage standing in its basin, as tall as the line it turns at, with a mouth
// at its head and a ball inside that rides the water. Calling, the ball is down and dark and the mouth is a
// dark hole; not calling, the ball is pale and seated against the mouth's pale ring. The ball is eased
// towards the water's height, so it rides and does not jump: the one thing this picture remembers, in the art,
// moved on only when the game's clock is, and wiped when the clock goes back, as it does on a restart.
import { TILE } from '../level.js';
import { C } from '../palette.js';
import { inked } from '../ink.js';
import { mouthOf } from '../parts/float.js';
import { seen, sprite, snap, canvasOf, inTiles, wantsPlate, wantsPairs } from './common.js';

// Its number of the drawing, lent to `DRAW` in src/draw.js: how quickly the ball is eased to its height.
const DRAW = {
  ballEase: 5,
};

const BALL = ['...BBBBB...', '..BHHBBBB..', '.BHHBBBBBB.', '.BHBBBBBBB.', 'BBBBBBBBBBB', 'BBBBBBBBBBB', 'BBBBBBBBBBS', '.BBBBBBBBS.', '.BBBBBBSSS.', '..BBBSSSS..', '...BSSSS...'];
const CALLING = { B: C.slate, H: C.steel, S: C.night };
const SEATED = { B: C.white, H: C.white, S: C.silver };
const WIDTH = 15;

function ease(own, to, time) {
  if (time === own.time) return;
  const at = own.time ?? -1;
  const dt = at < 0 || time < at ? 0 : Math.min(0.1, time - at);
  if (time < at) own.ball = null;
  own.ball = own.ball === null || own.ball === undefined ? to : own.ball + (to - own.ball) * Math.min(1, DRAW.ballEase * dt);
  own.time = time;
}

// The ball, painted once in each state with the line round it (the first time it is wanted, and kept: it is no
// part's own and no game's), and copied: a ball is a few dozen rectangles and
// it costs none a frame.
let balls = null;
const ballsOf = () =>
  (balls ??= [CALLING, SEATED].map((key) => {
    const canvas = canvasOf(13, 13);
    const real = canvas.getContext('2d');
    for (const x of [inked(real), real]) sprite(x, BALL, 1, 1, false, key);
    return canvas;
  }));

const centre = (f) => f.x * TILE + Math.floor((f.w * TILE) / 2);

export default {
  // The middle of the top of its box.
  mark: (f) => ({ x: centre(f), y: f.y * TILE }),
  knobs: { picture: DRAW },
  depth: 60,
  // The states a player must tell apart, for tools/shapes.mjs: calling and not, down in the water and seated at
  // the line, and at the one height where either may be.
  pairs: [
    { name: 'calling and not', a: (f) => Object.assign(f, { level: 1, out: 0, calling: false }), b: (f) => Object.assign(f, { level: 0.1, out: 1, calling: true }) },
    { name: 'calling and not, at one height', a: (f) => Object.assign(f, { level: 0.5, out: 0, calling: false }), b: (f) => Object.assign(f, { level: 0.5, out: 1, calling: true }) },
    ...wantsPairs,
  ],
  front(ctx, f, game, view) {
    const top = snap(mouthOf(f));
    const bottom = (f.y + f.h) * TILE;
    const x0 = centre(f) - 7;
    if (!seen(view, x0 - 1, top - 12, WIDTH + 2, bottom - top + 13)) return;
    const calling = f.out >= 1;
    const ride = Math.max(0, Math.min(1, f.level / f.high));
    ease(view.own, ride, game.time);
    // The ball rests a little over the floor of the basin and, risen, is seated a little under the mouth.
    const seat = top + 2;
    const rest = bottom - 3 - 11;
    const y = snap(rest + (seat - rest) * Math.max(0, Math.min(1, view.own.ball ?? 0)));
    // What it wants, if it wants one liquid, over the mouth.
    if (f.wants) wantsPlate(ctx, f.wants, x0 + 2, top - 11);
    // The cage: two rails, a rung or two, a foot.
    ctx.fillStyle = C.steel;
    ctx.fillRect(x0, top, 2, bottom - top);
    ctx.fillRect(x0 + WIDTH - 2, top, 2, bottom - top);
    ctx.fillStyle = C.silver;
    ctx.fillRect(x0, top, 1, bottom - top);
    ctx.fillRect(x0 + WIDTH - 2, top, 1, bottom - top);
    ctx.fillStyle = C.steel;
    for (let ry = bottom - 14; ry > top + 8; ry -= 14) if (seen(view, x0, ry, WIDTH, 1)) ctx.fillRect(x0 + 2, ry, WIDTH - 4, 1);
    ctx.fillRect(x0 - 1, bottom - 3, WIDTH + 2, 3);
    // The mouth: a cap on the rails. Calling, it is a dark hole; seated, a pale ring the ball is against.
    ctx.fillStyle = C.slate;
    ctx.fillRect(x0, top - 1, WIDTH, 4);
    ctx.fillStyle = C.steel;
    ctx.fillRect(x0, top - 1, WIDTH, 1);
    if (calling) {
      ctx.fillStyle = C.pitch;
      ctx.fillRect(x0 + 3, top, WIDTH - 6, 3);
    } else {
      ctx.fillStyle = C.white;
      ctx.fillRect(x0 + 3, top, WIDTH - 6, 1);
      ctx.fillRect(x0 + 3, top + 1, 1, 2);
      ctx.fillRect(x0 + WIDTH - 4, top + 1, 1, 2);
      ctx.fillStyle = C.silver;
      ctx.fillRect(x0 + 4, top + 2, WIDTH - 8, 1);
    }
    if (seen(view, x0, y, WIDTH, 11)) ctx.drawImage(ballsOf()[calling ? 0 : 1], x0 + 1, y - 1);
  },
  // Where a wire ends on it: the mouth.
  socket: (f) => ({ x: centre(f), y: Math.round(mouthOf(f)) }),
  // A tank it lets out draws no rod to it: its box is in tiles, and is no valve's place in pixels.
  rod: false,
  keep: (f) => ({ chains: [inTiles(f.x - 3, f.y - 6, f.w + 6, f.h + 12)], mushrooms: [inTiles(f.x - 1, f.y - 1, f.w + 2, f.h + 2)] }),
};
