// A treadle: a plate in the floor that is pressed down by weight. The player standing on it, or
// anything that stops the player and is not the level's own tiles resting on it (a crate, a slab of
// ice, a lift, a pan, a raft), brings its `out` up to 1, and when nothing does it falls back to 0.
// A block, which stops water alone, does not press it. It is a signal and nothing more: a board
// (a `bars`) wired from it is as far open as `out`, so is a tank or a pump, and it needs no
// sensor and lays no water. Its rule asks the game what stands over its plate (`ctx.stops`) and
// the player's own box, and names no kind.
//
//   { kind: 'treadle', id, x, y, w }
//
// `x`, `y` and `w` are in tiles: the plate is `w` tiles wide and a tile thick in the tile row `y`,
// which the level cuts out of its floor (a notch of open air, with the floor under it, the plate's
// top flush with the floor beside it). It is solid to the player and to water, and goes down a
// cell (two pixels) when `out` passes a half and up again when it falls under it, so a player
// standing on it goes down with it, and there is a step of one cell where a thing is shoved off it.
//
// `out` rises over `TREADLE.rise` seconds while it is pressed. Let go, it holds `TREADLE.linger`
// seconds and then falls over `TREADLE.fall`: so a hop, or a crate knocked and settling, does not
// chatter the board it drives, and a board shuts a little after its player has gone, not at the
// moment. Everything it is lives on the part, as plain data.
import { TILE, CELL, CPT, SOLID_WATER, SOLID_PLAYER, EMPTY, levelSize } from '../levels/grid.js';
import { T } from '../tuning.js';

// Its numbers, in seconds and cells. Lent to the tuning panel at `rules.treadle`, and read each step.
export const TREADLE = {
  // How long a press takes to bring `out` from 0 to 1.
  rise: 0.2,
  // How long it holds after nothing is on it, and how long it then takes to come from 1 to 0.
  linger: 0.3,
  fall: 0.5,
  // How far over its top a foot or a crate's bottom may be and still be on it, in cells: the plate
  // goes down a cell under what stands on it, and what stands on it takes a step or two to follow.
  reach: 2,
};

// Whether the player or any solid of another part is on the plate as it stands now.
function pressed(t, ctx) {
  const x0 = t.x * TILE;
  const x1 = (t.x + t.w) * TILE;
  const row = t.y * CPT + (t.down ? 1 : 0);
  const top = row * CELL;
  const p = ctx.player;
  const feet = p.y + T.playerH;
  if (p.x < x1 && p.x + T.playerW > x0 && feet <= top + 0.5 && feet >= top - TREADLE.reach * CELL) return true;
  for (let cy = row - TREADLE.reach; cy < row; cy++) for (let cx = t.x * CPT; cx < (t.x + t.w) * CPT; cx++) if (ctx.stops(cx, cy)) return true;
  return false;
}

// What a lint asks of a kind whose parts a crate can press: here, only so far as to say that
// something over the plate can be pressed by what the level puts there. A kind of the entries
// that rest on a floor by their own weight, boxed in tiles by `x`, `w` and `arm`.
const RESTS = ['ice', 'lift', 'raft', 'scales'];

export default {
  // A made-up one, for the tools that build a level of every kind: a plate in a notch in the floor
  // and a board over to its right, wired from it. Moved, it is pressed k of the way.
  sample: {
    size: [8, 4],
    make: (r) => {
      r.fill(r.x + 1, r.y + r.h, r.x + 3, r.y + r.h, EMPTY);
      return [
        { kind: 'treadle', id: r.id('treadle'), x: r.x + 1, y: r.y + r.h, w: 3 },
        { kind: 'bars', id: r.id('board'), flavour: 'door', from: r.id('treadle'), x: r.x + 6, y: r.y + r.h - 2, w: 1, h: 2 },
      ];
    },
    move: (t, k) => Object.assign(t, { out: k, down: k >= 0.5 }),
  },
  knobs: { treadle: TREADLE },
  events: {
    treadleDown: '{x, y} the plate went down under what is on it, said from the middle of its top',
    treadleUp: '{x, y} the plate came up, nothing being on it, said from the middle of its top',
  },
  create: (def) => ({ ...def, down: false, since: TREADLE.linger }),
  step(t, ctx) {
    const dt = ctx.dt;
    if (pressed(t, ctx)) {
      t.since = 0;
      t.out = Math.min(1, t.out + dt / TREADLE.rise);
    } else {
      t.since += dt;
      if (t.since > TREADLE.linger) t.out = Math.max(0, t.out - dt / TREADLE.fall);
    }
    const was = t.down;
    t.down = t.out >= 0.5;
    if (t.down !== was) ctx.emit({ type: t.down ? 'treadleDown' : 'treadleUp', x: (t.x + t.w / 2) * TILE, y: t.y * TILE, id: t.id });
  },
  // A tile thick and `w` wide, filling its notch: the top is the floor's at rest and a cell under
  // it pressed, and the foot is always the floor under.
  solids(t, put) {
    const top = t.y * CPT + (t.down ? 1 : 0);
    put(t.x * CPT, top, t.w * CPT, t.y * CPT + CPT - top, SOLID_WATER | SOLID_PLAYER);
  },
  // The proof stands the plate pressed, with its board open: where a level wants it, its stage names it.
  work(t) {
    Object.assign(t, { out: 1, down: true, since: 0 });
    return {};
  },
  // What its builders learnt, as rules: it drives something; its plate lies in a notch in a floor, a
  // tile of open air over a floor of the level's; and something can press it: a crate that can come
  // to it, or one of the things that rest by their own weight is over it.
  lint(def, level, look) {
    const said = [];
    const at = `the treadle "${def.id}" at tile ${def.x}, ${def.y}`;
    const columns = [def.x * CPT, (def.x + def.w) * CPT];
    if (!level.parts.some((p) => p.from === def.id || p.pump === def.id)) said.push(`${at} drives nothing: no part of the level is wired \`from\` it (a board, a tank) or pumped by it`);
    let notch = true;
    let floor = true;
    for (let cx = columns[0]; cx < columns[1]; cx++) {
      for (let cy = def.y * CPT; cy < (def.y + 1) * CPT; cy++) if (look.mask(cx, cy) & (SOLID_WATER | SOLID_PLAYER)) notch = false;
      for (let cy = (def.y + 1) * CPT; cy < (def.y + 1) * CPT + 2; cy++) if (!(look.mask(cx, cy) & SOLID_PLAYER)) floor = false;
    }
    if (!notch) said.push(`${at} has something solid in the tile row it lies in, over ${def.w} tiles: the plate fills a notch, so cut that row open (a notch ${def.w} tiles wide and one deep in the floor), where else the plate goes down into rock and nothing shows`);
    if (!floor) said.push(`${at} has no floor under its notch over its ${def.w} tiles: the plate lies on a floor, so leave the row under it (row ${def.y + 1}) solid`);
    // Something that can press it.
    const over = level.parts.some((p) => RESTS.includes(p.kind) && Number.isFinite(p.x) && p.x - (p.arm ?? 0) < def.x + def.w && p.x + (p.w ?? 0) + (p.arm ?? 0) > def.x && p.y <= def.y);
    if (!over && !crateCan(def, level, look)) {
      said.push(`${at} has nothing to press it but the player: no crate of the level, at its height or above, can be shoved or floated to it without a wall in the way, and nothing that rests on it is over it; put a crate where it can come to the plate, or lay a lift or a slab of ice over it`);
    }
    return said;
  },
};

// Whether a crate of the level, no lower than the plate's top, can come to rest on the plate, with
// the level's own walls the only thing in the way: it goes left and right as it is shoved, down as
// it falls, and up as water floats it, so the crate's box (six cells by four) is moved a cell at
// a time any way through cells that stop neither the water nor the player, and the plate is
// reached where its foot comes to the plate's top over the plate's columns.
function crateCan(def, level, look) {
  const crates = level.parts.filter((p) => p.kind === 'crate' && p.y + 8 <= def.y * CELL * CPT);
  if (!crates.length) return false;
  const { gw: w, gh: h } = levelSize(level);
  const BW = 6;
  const BH = 4;
  // A running sum of the walls, so a box is asked in four reads.
  const row = w + 1;
  const sum = new Int32Array(row * (h + 1));
  for (let cy = 0; cy < h; cy++) for (let cx = 0; cx < w; cx++) sum[(cy + 1) * row + cx + 1] = sum[cy * row + cx + 1] + sum[(cy + 1) * row + cx] - sum[cy * row + cx] + (look.mask(cx, cy) & (SOLID_WATER | SOLID_PLAYER) ? 1 : 0);
  const clear = (x, y) => x >= 0 && y >= 0 && x + BW <= w && y + BH <= h && sum[(y + BH) * row + x + BW] - sum[y * row + x + BW] - sum[(y + BH) * row + x] + sum[y * row + x] === 0;
  const seen = new Uint8Array(w * h);
  const queue = [];
  for (const c of crates) {
    const x = Math.round(c.x / CELL);
    const y = Math.round(c.y / CELL);
    if (clear(x, y) && !seen[y * w + x]) {
      seen[y * w + x] = 1;
      queue.push(y * w + x);
    }
  }
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q];
    const x = i % w;
    const y = (i - x) / w;
    const foot = y + BH;
    if (foot >= def.y * CPT && foot <= (def.y + 1) * CPT && x < (def.x + def.w) * CPT && x + BW > def.x * CPT) return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (!clear(nx, ny) || seen[ny * w + nx]) continue;
      seen[ny * w + nx] = 1;
      queue.push(ny * w + nx);
    }
  }
  return false;
}
