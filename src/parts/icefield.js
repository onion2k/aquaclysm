// A field of ice and how it melts under the jetpack's flame. It is not a kind of part, and
// `src/parts/index.js` does not list it: it is what every kind that holds ice shares, so that ice
// laid in a level melts by one piece of code, and a second kind can hold a field without importing
// the first.
//
// A field is a box in cells and a byte of mask bits for each cell in it, as a kind's `field`
// gives it to the game (see `field` in src/parts/index.js), with a heat beside each cell:
//
//   { x, y, w, h, cells, stamp, heat, total, left, hot, hx, hy, base, clock, fresh, stamped, due, warm, sayIn,
//     thin, crumb, list, thinAt, thinWhen, slivers, crumbs, crumbIn }
//
// `cells` is FROZEN where there is ice and 0 where there is none; `heat` is from 0 to 1 for each
// cell; `total` is how many cells were ice at the start and `left` how many still are; `hot` is
// how many the flame heated in the last step and `hx`, `hy` the middle of them in level pixels,
// for the picture and the effects. `base` is the level's mask (`level.base`), shared and never
// written, and what comes after it is the helper's own (from `thin` on, `crumble`'s). All of it is
// on the field, as plain data, so that a copy of the game (`snapshot` in src/game.js) is a copy of
// the ice and how it melts.
//
// A kind that holds ice makes its field with `iceField`, hands it to the game from `field`, and
// calls `thaw` once a step; `thaw` says where it is melting a few times a second, which the kind
// says as its `melt` event. Ice never forms here: a cell only ever stops being ice.
import { CELL, ICE, SOLID_WATER, SOLID_PLAYER } from '../levels/grid.js';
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
  // The down burn's cone (the jetpack turned over, `player.burning`), which blows no liquid: this
  // far either side of the middle of the player, a tile wider than the player on each side (five
  // pixels to the player's edge and eight more), reaching as far below the feet as the jet's, and
  // melting at the jet's rate by depth. Standing, the feet are on the ice, so it melts as a flame
  // hovering at its nearest does, and the player melts straight down through what they stand on.
  wide: 13,
  // A field is stamped into the mask again, and the mask sent to the liquid, at most this often
  // while it melts: the cells that reach full heat between two stamps wait for the next.
  every: 0.1,
  // While the flame is on ice, where it is melting is said this often.
  said: 0.25,
  // The ember (the gift, `ctx.kit.has('ember')`): while a flame is lit, the heat reaches this far
  // either side of the middle of the player (a tile past their edge, as the down burn's does) and
  // this far over their feet (their height and a tile more, over the head), by whatever the rock
  // lets through, and what is past the plain flame's cone takes `takes` seconds to melt, so a plug
  // three tiles by two goes in about that, all of it at once.
  ember: { side: 13, above: 22, takes: 0.6 },
};

const SOLID = SOLID_WATER | SOLID_PLAYER;

// A field of ice over a box of cells, { x, y, w, h }. `keep(cx, cy)` says whether a cell of the
// level is ice, all of the box if it is not given; `base` is the level's mask (`level.base`), so
// that the flame is stopped by the rock. A cell off the level is never ice. `size` is the level's
// (`level.size`), asked for and kept on the field as `gw` and `gh`, since the flame is asked about rock long after.
export function iceField(box, keep = null, base = null, size) {
  if (!size) throw new Error('A field of ice is made for a level size, and was given none.');
  const { x, y, w, h } = box;
  const { gw, gh } = size;
  const cells = new Uint8Array(w * h);
  let total = 0;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const cx = x + i;
      const cy = y + j;
      if (cx < 0 || cy < 0 || cx >= gw || cy >= gh) continue;
      if (keep && !keep(cx, cy)) continue;
      cells[j * w + i] = FROZEN;
      total++;
    }
  }
  // `base` is what is under the field, the level's own mask, which holds no ice: the flame is
  // stopped by rock between it and the ice, and does not melt through a floor.
  // What `crumble` keeps is there from the start, empty, so that every field has the one shape
  // whether its kind asks for crumbling or not: its lists are made the first time it is asked.
  // `fresh` is the field's clock up to which the flame does not heat it, ice too new to take heat:
  // nothing for ice a level lays, and nothing sets it now. It stays on the field so that a field keeps
  // the one shape it had, which the proof's speed depends on.
  return { x, y, w, h, gw, gh, cells, stamp: 0, heat: new Float32Array(w * h), total, left: total, hot: 0, hx: 0, hy: 0, base, clock: 0, fresh: 0, stamped: -Infinity, due: 0, warm: 0, sayIn: 0, thin: null, crumb: null, list: null, thinAt: NaN, thinWhen: -Infinity, slivers: 0, crumbs: 0, crumbIn: 0 };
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

// The flame's cone under a player as it is now, in cells: the jet's, or the down burn's while it
// burns (and, with neither lit, the down burn's, which is what would burn if it were pressed).
// The middle of the player and their feet in level pixels, how far either side it reaches, and the
// columns and rows a cell's middle may be in, the far ones in it.
//
// With the ember held (`ember` true) the heat also reaches a tile each side and over the head
// (`HEAT.ember`): `side` and `above` are then the ember's where they are the greater, `plain` the
// cone as it is without it, and `j0` the top row, the row to start from going down `jf`.
export function cone(player, ember = false) {
  const mid = player.x + T.playerW / 2;
  const feet = player.y + T.playerH;
  const plain = player.thrusting ? HEAT.side : HEAT.wide;
  const side = ember ? Math.max(plain, HEAT.ember.side) : plain;
  const above = ember ? Math.max(HEAT.above, HEAT.ember.above) : HEAT.above;
  return {
    mid,
    feet,
    side,
    above,
    plain,
    i0: Math.ceil((mid - side) / CELL - 0.5),
    i1: Math.floor((mid + side) / CELL - 0.5),
    j0: Math.ceil((feet - above) / CELL - 0.5),
    jf: Math.ceil((feet - HEAT.above) / CELL - 0.5),
    j1: Math.floor((feet + HEAT.below) / CELL - 0.5),
  };
}

// Whether there is ice the down burn could melt from where the player is: a cell of ice in its
// cone, in a column the rock (`base`, the level's mask) does not stop it in first. `mask` is the
// game's, where every field's ice is.
export function iceInReach(mask, base, player, size) {
  if (!size) throw new Error('Ice in reach is asked of a level size, and was given none.');
  const { mid, feet, i0, i1, j0, j1 } = cone({ x: player.x, y: player.y });
  for (let cx = Math.max(0, i0); cx <= Math.min(size.gw - 1, i1); cx++) {
    if (!(Math.abs((cx + 0.5) * CELL - mid) < HEAT.wide)) continue;
    for (let cy = Math.max(0, j0); cy <= Math.min(size.gh - 1, j1); cy++) {
      const dy = (cy + 0.5) * CELL - feet;
      if (!(dy > -HEAT.above && dy < HEAT.below)) continue;
      if (base && base[cy * size.gw + cx] & SOLID) break;
      if (mask[cy * size.gw + cx] & ICE) return true;
    }
  }
  return false;
}

// One step of the field under the player: while they burn, every cell of ice in the flame's cone
// that the flame can get to gains heat, faster the nearer their feet it is; the rest cools; and
// a cell at full heat stops being ice, at the next stamp. Gives back where it is melting,
// { x, y } in level pixels, when that is to be said, and null otherwise. `ember` is whether the
// player holds the ember: the flame then heats what is beside them and over their head too, going
// out from where they are and stopped by rock as it goes, and is as it was with it false.
export function thaw(f, player, dt, ember = false) {
  f.clock += dt;
  f.hot = 0;
  let sx = 0;
  let sy = 0;
  // The flame only heats what is in its cone and in reach, column by column from the feet down:
  // the jet's, or the down burn's, which is wider. A field still too new to take heat (its clock
  // not yet past `fresh`) is passed over, as if the flame were off it.
  if ((player.thrusting || player.burning) && f.left && f.clock > f.fresh + 1e-9) {
    const { mid, feet, side, plain, jf, j0, j1, i0: c0, i1: c1 } = cone(player, ember);
    const base = f.base;
    const i0 = Math.max(f.x, c0);
    const i1 = Math.min(f.x + f.w - 1, c1);
    const above = ember ? Math.max(HEAT.above, HEAT.ember.above) : HEAT.above;
    // One cell of the flame's: heated if it is ice, and how long it takes to melt is by its depth in the
    // plain cone, or the ember's own time where the plain flame would not have reached it.
    const heat = (cx, cy, dx, dy) => {
      if (cy < f.y || cy >= f.y + f.h) return;
      const k = (cy - f.y) * f.w + (cx - f.x);
      if (!f.cells[k]) return;
      const was = f.heat[k];
      if (was >= 1) return;
      const plainly = Math.abs(dx) < plain && dy > -HEAT.above && dy < HEAT.below;
      const takes = plainly ? HEAT.near + ((HEAT.far - HEAT.near) * Math.max(dy, 0)) / HEAT.below : HEAT.ember.takes;
      // A cell heated this step is marked past 1 for the moment, so the cooling below passes it.
      f.heat[k] = Math.min(1, was + dt / takes) + 2;
      if (was === 0) f.warm++;
      f.hot++;
      sx += cx;
      sy += cy;
    };
    const stopped = (cx, cy) => base && cy >= 0 && cy < f.gh && base[cy * f.gw + cx] & SOLID;
    for (let cx = i0; cx <= i1; cx++) {
      const dx = (cx + 0.5) * CELL - mid;
      if (!(Math.abs(dx) < side)) continue;
      // Going down from the feet's own row, as the flame always did: rock between the feet and the
      // ice keeps the flame off it, and off everything under it.
      for (let cy = jf; cy <= j1; cy++) {
        const dy = (cy + 0.5) * CELL - feet;
        if (!(dy > -above && dy < HEAT.below)) continue;
        if (stopped(cx, cy)) break;
        heat(cx, cy, dx, dy);
      }
      // With the ember, and going up from it, over the head, stopped by the rock over it in turn:
      // a column whose first cell is rock has nothing over it the flame can get to.
      if (ember && !stopped(cx, jf))
        for (let cy = jf - 1; cy >= j0; cy--) {
          const dy = (cy + 0.5) * CELL - feet;
          if (!(dy > -above)) break;
          if (stopped(cx, cy)) break;
          heat(cx, cy, dx, dy);
        }
    }
  }
  // What the flame did not touch cools; what it did is put back, and counted if it is at full heat.
  if (f.warm) {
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
    f.warm = warm;
    f.due = due;
  }
  // Cells at full heat go together, no more often than a stamp is let be made.
  if (f.due && f.clock - f.stamped >= HEAT.every - 1e-9) {
    for (let k = 0; k < f.heat.length; k++) if (f.heat[k] >= 1 && f.cells[k]) melt(f, k);
    f.due = 0;
    f.stamped = f.clock;
  }
  if (!f.hot) {
    f.sayIn = 0;
    return null;
  }
  f.hx = (sx / f.hot + 0.5) * CELL;
  f.hy = (sy / f.hot + 0.5) * CELL;
  f.sayIn -= dt;
  if (f.sayIn > 0) return null;
  f.sayIn += HEAT.said;
  if (f.sayIn <= 0) f.sayIn = HEAT.said;
  return { x: f.hx, y: f.hy };
}

// Ice too thin to stand goes by itself, a little at a time, with no flame on it: a kind asks for
// it by calling this once a step, before `thaw`, with its own numbers, `rule` = { sliver, sliverRate }
// (the ice asks for it). `solid(cx, cy)`
// is the game's (`ctx.solid`), what stops the water now; asked before `thaw` the mask holds every
// cell of this field as it is, since all it melted is stamped at the end of the step it melted in.
//
// A cell is a sliver when the run of ice it is in, along its row or along its column, is fewer
// than `rule.sliver` cells long with nothing solid at either end of it: air or water both sides.
// A run that meets rock, a grate, a solid or more ice at either end is not a sliver that way. Only
// a field the flame has already cut into has slivers: one whole as it was made is as its level laid
// it, however thin. A sliver goes from the ends of its run of slivers inward (a strip a cell or two
// wide from its top and its foot, a skin from where it meets what is left of the ice), each cell
// `1 / rule.sliverRate` seconds after the one before it in the run, so it crumbles and does not
// vanish; the cells due go together at the next stamp, no more often than the flame's do, and share
// the flame's stamps. Gives back where it is crumbling, { x, y } in level pixels, when that is to be
// said (as often as the flame's melting is), and null otherwise.
//
// What it keeps is on the field with the rest, as plain data: `thin`, for each cell, whether it is a
// sliver across a row (1) or down a column (2), worked out again whenever the field's stamp moves
// and at least as often as a stamp may be made,
// `thinAt` and `thinWhen` the stamp it was worked out at and when, `list` the cells it found (and
// any already due to go) and `slivers` how many; `crumb`, how far along each
// cell is to going, from 0, and due at 1; `crumbIn` the time to the next saying of it.
export function crumble(f, solid, dt, rule) {
  if (f.left === f.total || !f.left) return null;
  const { w, h, cells } = f;
  const now = f.clock + dt;
  // Worked out again when the field has changed, and as often as it may be stamped besides, since
  // what holds a run (another field, a solid) can change without this field changing.
  if (f.thinAt !== f.stamp || !(now - f.thinWhen < HEAT.every - 1e-9)) {
    f.thin ??= new Uint8Array(w * h);
    f.crumb ??= new Float32Array(w * h);
    const thin = f.thin;
    thin.fill(0);
    // Whether a run of ice ends against something that holds it: rock, a solid, or other ice.
    const held = (cx, cy) => solid(cx, cy);
    const most = rule.sliver;
    for (let j = 0; j < h; j++) {
      let i = 0;
      while (i < w) {
        if (!cells[j * w + i]) {
          i++;
          continue;
        }
        let e = i;
        while (e < w && cells[j * w + e]) e++;
        if (e - i < most && !held(f.x + i - 1, f.y + j) && !held(f.x + e, f.y + j)) for (let k = i; k < e; k++) thin[j * w + k] |= 1;
        i = e;
      }
    }
    for (let i = 0; i < w; i++) {
      let j = 0;
      while (j < h) {
        if (!cells[j * w + i]) {
          j++;
          continue;
        }
        let e = j;
        while (e < h && cells[e * w + i]) e++;
        if (e - j < most && !held(f.x + i, f.y + j - 1) && !held(f.x + i, f.y + e)) for (let k = j; k < e; k++) thin[k * w + i] |= 2;
        j = e;
      }
    }
    // The slivers, and any cell already due to go, listed so that a step looks at them alone.
    const list = [];
    for (let k = 0; k < thin.length; k++) {
      if (cells[k] && (thin[k] || f.crumb[k] >= 1)) list.push(k);
      // A cell that is no longer a sliver starts again from nothing, should it be one later.
      else if (f.crumb[k] < 1) f.crumb[k] = 0;
    }
    f.list = Int32Array.from(list);
    f.slivers = list.length;
    f.thinAt = f.stamp;
    f.thinWhen = now;
  }
  if (!f.slivers) {
    f.crumbIn = 0;
    return null;
  }
  const { thin, crumb, list } = f;
  // A sliver still standing and not yet due: what the ends of a run are found against.
  const live = (i, j) => i >= 0 && j >= 0 && i < w && j < h && thin[j * w + i] !== 0 && cells[j * w + i] !== 0 && crumb[j * w + i] < 1;
  // The ends of every run, found before any of them moves on, so that a run goes as fast down as up.
  const ends = [];
  for (const k of list) {
    const t = thin[k];
    if (!t || !cells[k] || crumb[k] >= 1) continue;
    const i = k % w;
    const j = (k - i) / w;
    // Thin across its row, it runs down its column, and the other way about; thin both ways, either.
    const end = (t & 1 && (!live(i, j - 1) || !live(i, j + 1))) || (t & 2 && (!live(i - 1, j) || !live(i + 1, j)));
    if (end) ends.push(k);
  }
  let due = 0;
  for (const k of ends) {
    // Due within a hair of 1 is due, so that a rate of a cell a step is a cell a step.
    crumb[k] = crumb[k] + dt * rule.sliverRate >= 1 - 1e-6 ? 1 : crumb[k] + dt * rule.sliverRate;
    if (crumb[k] >= 1) due++;
  }
  f.crumbs += due;
  // The cells due go together, at a stamp of their own or with the flame's.
  let sx = 0;
  let sy = 0;
  let gone = 0;
  if (f.crumbs && now - f.stamped >= HEAT.every - 1e-9) {
    for (const k of list) {
      if (crumb[k] < 1) continue;
      crumb[k] = 0;
      if (!cells[k]) continue;
      melt(f, k);
      gone++;
      sx += k % w;
      sy += Math.floor(k / w);
    }
    f.crumbs = 0;
    f.stamped = now;
  }
  f.crumbIn -= dt;
  if (!gone || f.crumbIn > 0) return null;
  f.crumbIn = HEAT.said;
  return { x: (f.x + sx / gone + 0.5) * CELL, y: (f.y + sy / gone + 0.5) * CELL };
}
