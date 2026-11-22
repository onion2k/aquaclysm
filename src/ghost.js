// The ghost: the path of a run, recorded from what `game.player` says and played back as a
// faint figure to race. It is only seen: nothing in the game reads it, and it is timed by
// the game's own fixed steps, so the same record always walks the same path.
//
// A record is `{ every, data }`: one sample every `every` steps, each sample four characters
// of `data` holding 24 bits: whether the down burn was lit (the top bit), x in whole level pixels
// (11 bits), y (10 bits), which way the player faced and whether the jet was lit. At ten samples a
// second that is 2,400 characters for a minute of run, as it is written to the store. The down
// burn's bit was the top bit of x before there was a down burn, and a level is never more than
// 2,047 pixels wide, so a record saved before it reads as it always did, the burn never lit.
//
// Ten bits of y stop at 1,023 pixels, which is 128 tiles, and a level may be taller than that and
// narrower than it is tall (64 by 180: 1,440 pixels down). A run of a level taller than it is wide is
// recorded `{ every, data, tall: true }` and keeps x in ten bits and y in eleven; the budget on a level's
// tiles (src/levels/index.js) keeps a wide level's y within ten bits and a tall level's x within ten.
// A record that says nothing of it is read as it always was, and one that says anything but `true` is refused.
import { T } from './tuning.js';
import { C } from './palette.js';

export const GHOST = {
  // Steps between samples: six is ten a second, which a jetpack's arcs survive being joined
  // by straight lines.
  every: 6,
  // The most samples kept, ten minutes of them: a run longer than that has a ghost that stops.
  most: 6000,
  // A gap between two samples wider than this is a jump (a test moving the player), and is
  // shown as one rather than as a slide across the level.
  jump: 48,
  // How solid the figure is drawn, and how near the player it must be to be left out, so the
  // two do not smear into one at the start of a run.
  alpha: 0.7,
  near: 5,
};

// How a sample is packed: where x and y sit and how far each goes, for a wide level and a tall one.
const WIDE = { xAt: 12, xMost: 2047, yMost: 1023 };
const TALL = { xAt: 13, xMost: 1023, yMost: 2047 };
const yAt = 2;
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const VALUE = new Map([...ABC].map((ch, i) => [ch, i]));
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

// Records a run. `sample` is called after every step of the game with the game.
// `size` is the size of the level the run is of, asked for: it says which packing the run is kept in.
export function createRecorder(size) {
  if (!Number.isFinite(size?.pxW) || !Number.isFinite(size?.pxH)) throw new Error('A run is recorded in the packing of its level, and was given no size for it.');
  let steps = 0;
  let count = 0;
  const tall = size.pxH > size.pxW;
  const parts = [];
  return {
    get samples() {
      return count;
    },
    sample(game) {
      const due = steps % GHOST.every === 0;
      steps++;
      if (!due || count >= GHOST.most) return;
      const p = game.player;
      const pack = tall ? TALL : WIDE;
      const x = clamp(Math.round(p.x), 0, pack.xMost);
      const y = clamp(Math.round(p.y), 0, pack.yMost);
      const bits = (p.burning && !p.thrusting ? 1 << 23 : 0) | (x << pack.xAt) | (y << yAt) | (p.facing < 0 ? 2 : 0) | (p.thrusting ? 1 : 0);
      parts.push(ABC[(bits >> 18) & 63] + ABC[(bits >> 12) & 63] + ABC[(bits >> 6) & 63] + ABC[bits & 63]);
      count++;
    },
    // The record so far, in the shape that is saved.
    finish: () => (tall ? { every: GHOST.every, data: parts.join(''), tall: true } : { every: GHOST.every, data: parts.join('') }),
  };
}

// Checks a record as if anyone had written it, and gives back a clean copy or null: the
// wrong types, a length that is not whole samples, more than the most there can be, a
// character from outside the alphabet, a `tall` that is anything but true and a place outside the level
// are each refused. `size` is the size of the level the record belongs to, asked for: a record is held to
// its own level's, and one held to another's is refused or let through in silence.
export function cleanGhost(raw, size) {
  if (!raw || typeof raw !== 'object') return null;
  if (!Number.isFinite(size?.pxW) || !Number.isFinite(size?.pxH)) throw new Error('A ghost is held to its level, and was given no size for it.');
  const { every, data } = raw;
  if (raw.tall !== undefined && raw.tall !== true) return null;
  const pack = raw.tall === true ? TALL : WIDE;
  if (!Number.isInteger(every) || every < 1 || every > 60) return null;
  if (typeof data !== 'string' || data.length === 0 || data.length % 4 !== 0 || data.length > GHOST.most * 4) return null;
  for (let i = 0; i < data.length; i += 4) {
    const a = VALUE.get(data[i]);
    const b = VALUE.get(data[i + 1]);
    const c = VALUE.get(data[i + 2]);
    const d = VALUE.get(data[i + 3]);
    if (a === undefined || b === undefined || c === undefined || d === undefined) return null;
    const bits = (a << 18) | (b << 12) | (c << 6) | d;
    if (((bits >> pack.xAt) & pack.xMost) > size.pxW || ((bits >> yAt) & pack.yMost) > size.pxH) return null;
  }
  return raw.tall === true ? { every, data, tall: true } : { every, data };
}

// The game's clock at a clean record's last sample, in seconds: the run it was taken from
// ended within one interval after it.
export const ghostLength = (record, step = T.step) => ((record.data.length / 4 - 1) * record.every + 1) * step;

// Plays a record back. `at(time)` gives where the ghost is at that reading of the game's
// clock as { x, y, facing, thrusting, burning }, or null once its run is over. A record that does
// not pass `cleanGhost` for the level's `size` gives no ghost at all.
export function createGhost(raw, size, step = T.step) {
  const record = cleanGhost(raw, size);
  if (!record) return null;
  const n = record.data.length / 4;
  const xs = new Int16Array(n);
  const ys = new Int16Array(n);
  const flags = new Uint8Array(n);
  const pack = record.tall ? TALL : WIDE;
  for (let i = 0; i < n; i++) {
    const at = (k) => VALUE.get(record.data[i * 4 + k]);
    const bits = (at(0) << 18) | (at(1) << 12) | (at(2) << 6) | at(3);
    xs[i] = (bits >> pack.xAt) & pack.xMost;
    ys[i] = (bits >> yAt) & pack.yMost;
    flags[i] = (bits & 3) | ((bits >> 21) & 4);
  }
  const out = { x: 0, y: 0, facing: 1, thrusting: false, burning: false };
  return {
    record,
    samples: n,
    // How long the recorded run lasts, in seconds of the game's clock.
    length: ghostLength(record, step),
    at(time) {
      // Sample k was taken after step k * every + 1, since the first step is the first sample.
      const f = Math.max(0, (time / step - 1) / record.every);
      // The run went on for up to one interval after its last sample, to the step that ended
      // it, so the last place is held that long before the ghost is gone.
      if (f > n) return null;
      const i = Math.min(n - 1, Math.floor(f));
      const j = Math.min(n - 1, i + 1);
      const jumped = Math.abs(xs[j] - xs[i]) > GHOST.jump || Math.abs(ys[j] - ys[i]) > GHOST.jump;
      const k = jumped ? 0 : f - i;
      out.x = xs[i] + (xs[j] - xs[i]) * k;
      out.y = ys[i] + (ys[j] - ys[i]) * k;
      out.facing = flags[i] & 2 ? -1 : 1;
      out.thrusting = !!(flags[i] & 1);
      out.burning = !!(flags[i] & 4);
      return out;
    },
  };
}

// The figure: the player's outline, tufts of hair and all, and nothing inside it but the band of their goggles, facing right.
const FIGURE = [
  '...X.XXXX.',
  '..X.....X.',
  '..XXXXXXX.',
  '..X..X..X.',
  '..X....X..',
  'XX.XXXXX..',
  'X.X.....X.',
  'X.X.....X.',
  'X.X....X..',
  'XX.X..X...',
  '...XXXX...',
  '...X..X...',
  '...X..X...',
  '..XX..XX..',
];

// Draws the ghost in the world, on the layer it is given, at this reading of the game's
// clock. It is left out where it stands on the player, and drawn in whole pixels.
export function drawGhost(ctx, ghost, time, cam, player) {
  const at = ghost?.at(time);
  if (!at) return false;
  const x = Math.round(at.x);
  const y = Math.round(at.y);
  if (player && Math.abs(player.x - x) < GHOST.near && Math.abs(player.y - y) < GHOST.near) return false;
  const sx = x - cam.x;
  const sy = y - cam.y;
  if (sx < -T.playerW || sy < -T.playerH - 6 || sx > ctx.canvas.width || sy > ctx.canvas.height) return false;
  ctx.save();
  // The figure shimmers a little, by the game's clock, so it reads as something not quite there.
  const a = GHOST.alpha * (0.8 + 0.2 * Math.sin(time * 9));
  const flip = (row, c) => sx + (at.facing < 0 ? row.length - 1 - c : c);
  // A faint body inside a brighter outline, so it reads as a figure and not as a wire.
  ctx.globalAlpha = a * 0.35;
  ctx.fillStyle = C.sky;
  for (let r = 0; r < FIGURE.length; r++) {
    const row = FIGURE[r];
    const from = row.indexOf('X');
    const to = row.lastIndexOf('X');
    for (let c = from + 1; c < to; c++) if (row[c] !== 'X') ctx.fillRect(flip(row, c), sy + r, 1, 1);
  }
  ctx.globalAlpha = a;
  ctx.fillStyle = C.cyan;
  for (let r = 0; r < FIGURE.length; r++) {
    const row = FIGURE[r];
    for (let c = 0; c < row.length; c++) if (row[c] === 'X') ctx.fillRect(flip(row, c), sy + r, 1, 1);
  }
  if (at.thrusting) {
    ctx.fillStyle = C.white;
    ctx.fillRect(sx + (at.facing < 0 ? 8 : 0), sy + 10, 2, 2 + (Math.floor(time * 30) % 3));
  } else if (at.burning) {
    // The down burn's flame, the jet's turned over: up the pack from its root, as the player's is.
    const len = 2 + (Math.floor(time * 30) % 3);
    ctx.fillStyle = C.white;
    ctx.fillRect(sx + (at.facing < 0 ? 8 : 0), sy + 9 - len, 2, len);
  }
  ctx.restore();
  return true;
}
