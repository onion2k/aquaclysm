// A field of ice and how it melts under the jetpack's flame. It is not a kind of part, and
// `src/parts/index.js` does not list it: it is what every kind that holds ice shares, so that ice
// laid in a level and ice the player makes melt the same way, by the same code, and a second kind
// can hold a field without importing the first.
//
// A field is a box in cells and a byte of mask bits for each cell in it, as a kind's `field`
// gives it to the game (see `field` in src/parts/index.js), with a heat beside each cell:
//
//   { x, y, w, h, cells, stamp, heat, total, left, hot, hx, hy }
//
// `cells` is FROZEN where there is ice and 0 where there is none; `heat` is from 0 to 1 for each
// cell; `total` is how many cells were ice at the start and `left` how many still are; `hot` is
// how many the flame heated in the last step and `hx`, `hy` the middle of them in level pixels,
// for the picture and the effects. Everything else on it is the helper's own.
//
// A kind that holds ice makes its field with `iceField`, hands it to the game from `field`, and
// calls `thaw` once a step; `thaw` says where it is melting a few times a second, which the kind
// says as its `melt` event. Ice never forms here: a cell only ever stops being ice.
import { CELL, GW, GH, ICE, SOLID_WATER, SOLID_PLAYER } from '../levels/grid.js';
import { T } from '../tuning.js';

// What a cell of ice is in the mask: it holds the liquid in it still, and stops the player and the
// liquid alike.
export const FROZEN = ICE | SOLID_WATER | SOLID_PLAYER;

// The numbers of the melting, in seconds and level pixels.
export const HEAT = {
  // How long the flame takes to melt a cell at the player's feet, and one at the end of its cone.
  // In between it is as far along as the cell is down the cone. The plan said a third of a second
  // and a second and a half; but the pack lifts the player off the ice as it burns, so a burn is
  // feathered and the flame is seldom at its nearest, and played with those a floor two tiles
  // thick took six or seven seconds to go through. With these it takes two or three.
  near: 0.15,
  far: 0.6,
  // How long a cell at full heat takes to cool to nothing once the flame is off it, so that ice
  // half melted and left is whole again in a few seconds. A feathered burn leaves the ice between
  // its puffs, and with three seconds, as the plan had it, a third of each puff was lost.
  cool: 4,
  // The flame's cone, which must be the one that blows the liquid about (`UPDATE` in
  // src/liquid.js): this far either side of the middle of the player, from this far above their
  // feet to this far below. A cell is in it when its middle is.
  side: 7,
  above: 2,
  below: 22,
  // A field is stamped into the mask again, and the mask sent to the liquid, at most this often
  // while it melts: the cells that reach full heat between two stamps wait for the next.
  every: 0.1,
  // While the flame is on ice, where it is melting is said this often.
  said: 0.25,
};

const SOLID = SOLID_WATER | SOLID_PLAYER;
// What is under each field: the level's own mask (`level.base`), which holds no ice, so that the
// flame is stopped by rock between it and the ice and does not melt through a floor. Kept off the
// field so that a field is plain data to print.
const UNDER = new WeakMap();
// What each field keeps between steps that is the helper's own, off the field for the same reason.
const OWN = new WeakMap();

// A field of ice over a box of cells, { x, y, w, h }. `keep(cx, cy)` says whether a cell of the
// level is ice, all of the box if it is not given; `base` is the level's mask (`level.base`), so
// that the flame is stopped by the rock. A cell off the level is never ice.
export function iceField(box, keep = null, base = null) {
  const { x, y, w, h } = box;
  const cells = new Uint8Array(w * h);
  let total = 0;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const cx = x + i;
      const cy = y + j;
      if (cx < 0 || cy < 0 || cx >= GW || cy >= GH) continue;
      if (keep && !keep(cx, cy)) continue;
      cells[j * w + i] = FROZEN;
      total++;
    }
  }
  const f = { x, y, w, h, cells, stamp: 0, heat: new Float32Array(w * h), total, left: total, hot: 0, hx: 0, hy: 0 };
  if (base) UNDER.set(f, base);
  OWN.set(f, { clock: 0, stamped: -Infinity, due: 0, warm: 0, sayIn: 0 });
  return f;
}

// A cell of the field, by its place in `cells`, stops being ice now. It is stamped with the next
// step's mask, whoever asks.
export function melt(f, i) {
  if (!f.cells[i]) return;
  f.cells[i] = 0;
  f.heat[i] = 0;
  f.left--;
  f.stamp++;
}

// All of it goes at once, as tools/reach.mjs works it.
export function meltAll(f) {
  for (let i = 0; i < f.cells.length; i++) melt(f, i);
}

// Whether a cell of the level, in cells, is ice in this field.
export const iceAt = (f, cx, cy) => cx >= f.x && cy >= f.y && cx < f.x + f.w && cy < f.y + f.h && f.cells[(cy - f.y) * f.w + (cx - f.x)] !== 0;

// One step of the field under the player: while they burn, every cell of ice in the flame's cone
// that the flame can get to gains heat, faster the nearer their feet it is; the rest cools; and
// a cell at full heat stops being ice, at the next stamp. Gives back where it is melting,
// { x, y } in level pixels, when that is to be said, and null otherwise.
export function thaw(f, player, dt) {
  const own = OWN.get(f);
  own.clock += dt;
  f.hot = 0;
  let sx = 0;
  let sy = 0;
  // The flame only heats what is in its cone and in reach, column by column from the feet down.
  if (player.thrusting && f.left) {
    const mid = player.x + T.playerW / 2;
    const feet = player.y + T.playerH;
    const base = UNDER.get(f);
    const i0 = Math.max(f.x, Math.ceil((mid - HEAT.side) / CELL - 0.5));
    const i1 = Math.min(f.x + f.w - 1, Math.floor((mid + HEAT.side) / CELL - 0.5));
    const j0 = Math.ceil((feet - HEAT.above) / CELL - 0.5);
    const j1 = Math.floor((feet + HEAT.below) / CELL - 0.5);
    for (let cx = i0; cx <= i1; cx++) {
      const dx = (cx + 0.5) * CELL - mid;
      if (!(Math.abs(dx) < HEAT.side)) continue;
      for (let cy = j0; cy <= j1; cy++) {
        const dy = (cy + 0.5) * CELL - feet;
        if (!(dy > -HEAT.above && dy < HEAT.below)) continue;
        // Rock between the feet and the ice keeps the flame off it, and off everything under it.
        if (base && cy >= 0 && cy < GH && base[cy * GW + cx] & SOLID) break;
        if (cy < f.y || cy >= f.y + f.h) continue;
        const k = (cy - f.y) * f.w + (cx - f.x);
        if (!f.cells[k]) continue;
        const was = f.heat[k];
        if (was >= 1) continue;
        const takes = HEAT.near + ((HEAT.far - HEAT.near) * Math.max(dy, 0)) / HEAT.below;
        // A cell heated this step is marked past 1 for the moment, so the cooling below passes it.
        f.heat[k] = Math.min(1, was + dt / takes) + 2;
        if (was === 0) own.warm++;
        f.hot++;
        sx += cx;
        sy += cy;
      }
    }
  }
  // What the flame did not touch cools; what it did is put back, and counted if it is at full heat.
  if (own.warm) {
    const fall = dt / HEAT.cool;
    let warm = 0;
    let due = 0;
    for (let k = 0; k < f.heat.length; k++) {
      let h = f.heat[k];
      if (h === 0) continue;
      // A cell at full heat waits for the next stamp as it is, flame or no flame.
      h = h > 1.5 ? h - 2 : h >= 1 ? 1 : Math.max(0, h - fall);
      f.heat[k] = h;
      if (h > 0) warm++;
      if (h >= 1) due++;
    }
    own.warm = warm;
    own.due = due;
  }
  // Cells at full heat go together, no more often than a stamp is let be made.
  if (own.due && own.clock - own.stamped >= HEAT.every - 1e-9) {
    for (let k = 0; k < f.heat.length; k++) if (f.heat[k] >= 1 && f.cells[k]) melt(f, k);
    own.due = 0;
    own.stamped = own.clock;
  }
  if (!f.hot) {
    own.sayIn = 0;
    return null;
  }
  f.hx = (sx / f.hot + 0.5) * CELL;
  f.hy = (sy / f.hot + 0.5) * CELL;
  own.sayIn -= dt;
  if (own.sayIn > 0) return null;
  own.sayIn += HEAT.said;
  if (own.sayIn <= 0) own.sayIn = HEAT.said;
  return { x: f.hx, y: f.hy };
}
