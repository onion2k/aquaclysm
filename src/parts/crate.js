// A crate: a small box of planks, a tile and a half across, that floats on whatever water is
// under it, drifts with that water's current, and is shoved along by the player walking into its
// side. It is solid to the player and not to the liquid, which runs through it. It stays in the
// level: it is never lost down a drain, and nothing takes it away. Its def is its top-left corner
// in level pixels; it falls from there to whatever is under it.
//
//   { kind: 'crate', id, x, y }
//
// It can never pin the player. It never moves to where it would be inside them: a crate drifting
// at them stops short of them, so they always have room to walk into it and shove it away, or to
// fly off; it does not come down on them, and it does not rise under them unless they have room
// over their head to be lifted into. A shove is always away from the player.
import { CELL, CPT, SOLID_WATER, SOLID_PLAYER } from '../levels/grid.js';
import { T } from '../tuning.js';
import { comes, wallBeside, drains, HOLDS } from './crateways.js';

// Its numbers. Lengths in pixels, speeds in pixels a second.
export const CRATE = {
  w: 12,
  h: 8,
  // How deep it sits: its waterline is this far under its top, so half of it is in the water.
  draft: 4,
  // Its sensor reaches this far over and under it, so it sees the water it is about to meet.
  reach: 16,
  // How fast it goes after the surface it reads, up and down, and how close is close enough:
  // within `slack` it stays put, which is what keeps a late and flickering reading from shaking it.
  // A cell of slack is what it takes in a real basin, whose water sloshes by a pixel or so for a
  // while after a flood, so that a crate at rest stays at rest rather than bobbing a cell to and fro.
  up: 40,
  down: 40,
  slack: 2,
  // The surface it reads is smoothed over this long.
  smooth: 0.4,
  // Particles in a cell of water standing still, in the top two tiles of it that its box sees: a
  // little under rest, as the real liquid stands near its surface, counted particle by particle on
  // the GPU (deeper down it is squeezed to a tenth over rest, which the box never reaches).
  full: T.rest * 0.95,
  // Fewer particles than this in its box is no water at all.
  dry: 4,
  // How much of the water's speed it takes, and how fast it takes it on; how fast it stops when
  // aground; how fast a shove moves it.
  drift: 0.5,
  // Water moving slower than this, in pixels a second, is still water to it: what is left sloshing
  // in a basin after a flood does not walk it, and its rider, about.
  calm: 20,
  grip: 2,
  aground: 300,
  shove: 40,
  // A drifting crate stops this far short of the player.
  gap: CELL,
  // A rider is carried while their feet are on its lid or no more than this over it: a splash
  // lifts a rider off the lid for a moment, and they land back on it, not where it was.
  ride: 8,
  // A knock is said when it is stopped at more than this, and no more often than every `quiet`.
  knock: 30,
  quiet: 0.25,
};

// The box of cells over a plate, a tile high, where a stream that runs over it comes in.
const plateBox = (p) => [p.x * CPT, p.y * CPT - CPT, (p.x + p.w) * CPT, p.y * CPT];

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
// Where it is solid: on a cell, as everything that moves is stamped.
const cellOf = (v) => Math.round(v / CELL) * CELL;
const overlaps = (p, x, y, w, h) => p.x < x + w && p.x + T.playerW > x && p.y < y + h && p.y + T.playerH > y;

// Whether the crate's box at (x, y) in level pixels, on its cells, meets anything that stops the
// water or the player as the game's mask has it now: the level's walls, and every solid that moves
// (a gate, a lift, another crate) where it was last stamped. The crate's own cells, `own`, a box
// of cells where it was stamped, are not asked about but for the level's own rock in them, so that
// it does not meet itself.
function walled(c, ctx, own, x, y) {
  const x0 = Math.round(x / CELL);
  const y0 = Math.round(y / CELL);
  const x1 = x0 + CRATE.w / CELL;
  const y1 = y0 + CRATE.h / CELL;
  if (x0 < 0 || y0 < 0 || x1 > ctx.size.gw || y1 > ctx.size.gh) return true;
  for (let cy = y0; cy < y1; cy++)
    for (let cx = x0; cx < x1; cx++) {
      if (cx >= own.x && cx < own.x + own.w && cy >= own.y && cy < own.y + own.h && !(c.base[cy * ctx.size.gw + cx] & (SOLID_WATER | SOLID_PLAYER))) continue;
      if (ctx.solid(cx, cy)) return true;
    }
  return false;
}

// Moves the crate by (dx, dy), no more than a cell at a time, until a wall or `kept(x, y)` (a box
// on its cells it must not go to, the player's) stops it, and says whether it went all the way.
// Stopped, it is left where it last was clear, which is on the cells next to what stopped it.
function slide(c, ctx, own, dx, dy, kept) {
  const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / CELL);
  for (let i = 0; i < n; i++) {
    const nx = c.x + dx / n;
    const ny = c.y + dy / n;
    const moved = cellOf(nx) !== cellOf(c.x) || cellOf(ny) !== cellOf(c.y);
    if (moved && (walled(c, ctx, own, nx, ny) || kept(cellOf(nx), cellOf(ny)))) return false;
    c.x = nx;
    c.y = ny;
  }
  return true;
}

// Where the surface of the water is, in level pixels, from a count of particles in a box of cells
// as it was read: the water is laid into the open cells of the box from its floor up, a cell's
// worth of particles to each, and where it runs out is the surface. That is where the water was
// when it was read, which is where it still is, near enough, wherever the crate has gone since:
// so a late reading of a box that has moved is still a reading of the water. Null for none; the
// top of the box if the box is full.
// `size` is the level's, asked for.
export function surfaceOf(base, count, [x0, y0, x1, y1], size) {
  if (!size) throw new Error('A surface is read off the level, and was given its size for none.');
  if (count < CRATE.dry) return null;
  let left = count;
  for (let cy = y1 - 1; cy >= y0; cy--) {
    let open = 0;
    for (let cx = x0; cx < x1; cx++) if (cy >= 0 && cy < size.gh && cx >= 0 && cx < size.gw && !(base[cy * size.gw + cx] & SOLID_WATER)) open++;
    const holds = open * CRATE.full;
    if (left < holds) return (cy + 1 - left / holds) * CELL;
    left -= holds;
  }
  return y0 * CELL;
}

export default {
  // A made-up one, for the tools that build a level of every kind: on the floor.
  sample: {
    size: [4, 3],
    make: (r) => [{ kind: 'crate', id: r.id('crate'), x: r.X + 8, y: r.floor - 8 }],
  },
  events: { knock: '{x, y, speed, wet} the crate was stopped hard: by a wall or the floor (wet 0), or by the water it fell into (wet 1)' },
  // What its builders learnt on the real liquid (tools/kinds/crate/liquid.mjs): a trough that drains carries a
  // crate along its floor to whatever stops it, the wall at the end of the basin or a wall the water goes through
  // (a grate), so a plate a crate is to be left on has such a wall just past one end of it.
  lint(def, level, look) {
    const said = [];
    if (!drains(level)) return said;
    for (const plate of level.parts.filter((p) => p.kind === 'treadle')) {
      if (!comes(level, look, plate, [def])) continue;
      // A stream over the plate: a mouth wider than a tile pours more than a drain behind a grate wall takes.
      const wide = look.feeds(plateBox(plate)).sources.filter((s) => s.mouth > 1);
      if (wide.length)
        said.push(
          `the crate "${def.id}" can come to the treadle "${plate.id}" at tile ${plate.x}, ${plate.y}, and the stream of "${wide[0].id}" (a mouth ${wide[0].mouth} tiles wide) runs over the plate: measured on the GPU, a stream from a mouth one tile wide held a crate on its plate for sixty seconds of the game, with a drain four tiles wide behind a grate wall, and one from a mouth two tiles wide, with a drain four or six tiles wide, flooded the trough and floated it off in 2 of 2; let a tank over a plate have a mouth one tile wide`,
        );
      const gap = wallBeside(level, look, plate);
      if (gap <= HOLDS) continue;
      said.push(
        `the crate "${def.id}" can come to the treadle "${plate.id}" at tile ${plate.x}, ${plate.y}, and the level has a drain, but nothing stops a crate within ${HOLDS * CELL} pixels of either end of the plate (the nearest wall is ${gap === Infinity ? 'none' : `${gap * CELL}`} pixels off): water that drains carries a crate along the floor to whatever stops it, the far wall of its basin or a grate wall, and measured on the GPU a crate was left 2 to 6 tiles past a plate that had open floor beyond it, in 6 of 6 starts, and on it in 3 of 3 with a grate wall a tile past its end; put a wall, or a grate (which water goes through), no more than ${HOLDS * CELL} pixels past the end of the plate on the side the water leaves by`,
      );
    }
    return said;
  },
  create: (def, level) => ({ x: def.x, y: def.y, w: CRATE.w, h: CRATE.h, vx: 0, vy: 0, surface: null, afloat: false, ridden: false, quiet: 0, base: level.base }),
  probes(c) {
    const x0 = Math.round(c.x / CELL);
    const y0 = Math.round(c.y / CELL);
    return [[x0, y0 - CRATE.reach / CELL, x0 + CRATE.w / CELL, y0 + (CRATE.h + CRATE.reach) / CELL]];
  },
  step(c, ctx) {
    const p = ctx.player;
    const dt = ctx.dt;
    const [count, sx] = ctx.readings[0];
    const read = surfaceOf(c.base, count, ctx.seen[0], ctx.size);
    c.quiet = Math.max(0, c.quiet - dt);
    const knock = (speed, wet) => {
      if (speed < CRATE.knock || c.quiet > 0) return;
      c.quiet = CRATE.quiet;
      ctx.emit({ type: 'knock', x: c.x + CRATE.w / 2, y: c.y + CRATE.h, speed, wet: wet ? 1 : 0, id: c.id });
    };
    const cx = cellOf(c.x);
    const cy = cellOf(c.y);
    // On it, and in it, are both by its cells, where it is solid and where the player meets it.
    const feet = p.y + T.playerH;
    c.ridden = p.x < cx + CRATE.w && p.x + T.playerW > cx && feet <= cy + 1 && feet >= cy - CRATE.ride;

    // Up and down. Afloat, it goes after the surface it reads at its own pace; with no water
    // under it, it falls, and lands on the level's floor.
    const was = c.afloat;
    if (read === null) c.surface = null;
    else c.surface = c.surface === null ? read : c.surface + (read - c.surface) * Math.min(1, dt / CRATE.smooth);
    let ny = c.y;
    if (c.surface !== null && c.surface - CRATE.draft <= c.y + CRATE.h) {
      c.afloat = true;
      if (!was) knock(c.vy, true);
      const target = c.surface - CRATE.draft;
      const off = target - c.y;
      c.vy = 0;
      if (Math.abs(off) > CRATE.slack) ny = off > 0 ? Math.min(target, c.y + CRATE.down * dt) : Math.max(target, c.y - CRATE.up * dt);
    } else {
      c.afloat = false;
      c.vy = Math.min(T.maxFall, c.vy + T.gravity * dt);
      ny = c.y + c.vy * dt;
    }
    // A cell at a time, so that it is never stamped through anything, and stops flush with what
    // stopped it. It does not come down onto the player, and lifts them only if they have room
    // over their head to be lifted into: otherwise it waits where it is, still meaning to go.
    // What stops it is said only when it is the level: it never touches the player to knock on them.
    let held = false;
    const keep = (hit) => (hit && (held = true), hit);
    const fall = c.vy;
    // Where it was stamped, which is where it is at the start of its step: its own cells in the mask.
    const own = { x: cx / CELL, y: cy / CELL, w: CRATE.w / CELL, h: CRATE.h / CELL };
    if (!slide(c, ctx, own, 0, ny - c.y, (x, y) => keep(!(y < cellOf(c.y) && ctx.fits(p.x, y - T.playerH)) && overlaps(p, x, y, CRATE.w, CRATE.h)))) {
      if (!c.afloat && !held) knock(fall, false);
      c.vy = 0;
    }

    // Across. Afloat, it takes on the current's speed, ridden or not, and carries its rider with it;
    // aground it stops.
    const flow = count >= CRATE.dry ? sx / count : 0;
    const wvx = Math.abs(flow) < CRATE.calm ? 0 : flow;
    if (c.afloat) c.vx += (wvx * CRATE.drift - c.vx) * Math.min(1, CRATE.grip * dt);
    else {
      const f = CRATE.aground * dt;
      c.vx = Math.abs(c.vx) <= f ? 0 : c.vx - Math.sign(c.vx) * f;
    }
    // A shove: the player beside it, level with it, walking into it. It goes away from them.
    const level = p.y < cy + CRATE.h && p.y + T.playerH > cy;
    const input = ctx.input;
    if (level && input.right && !input.left && Math.abs(p.x + T.playerW - cx) <= 1) c.vx = Math.max(c.vx, CRATE.shove);
    if (level && input.left && !input.right && Math.abs(p.x - (cx + CRATE.w)) <= 1) c.vx = Math.min(c.vx, -CRATE.shove);
    // It stops short of a player it is drifting at, by `gap`, and never moves into one.
    const towards = level && (c.vx > 0 ? p.x >= cx + CRATE.w - 1 : p.x + T.playerW <= cx + 1);
    held = false;
    const gap = towards ? CRATE.gap : 0;
    const from = cellOf(c.x);
    const blocked = (x, y) => keep(overlaps(p, x - gap, y, CRATE.w + 2 * gap, CRATE.h));
    let went = slide(c, ctx, own, c.vx * dt, 0, blocked);
    // Aground, it steps up a lip one cell high, as the player walks up a ledge, so that a crate left
    // on a plate that has gone down (a cell under the floor beside it) can be shoved off it. Lifted a
    // cell, it goes on across, and comes down on what is there; where it still cannot go, it is put back.
    if (!went && !held && !c.afloat && c.vx !== 0) {
      const y = c.y;
      if (slide(c, ctx, own, 0, -CELL, blocked) && slide(c, ctx, own, c.vx * dt, 0, blocked)) went = true;
      else c.y = y;
    }
    if (!went) {
      if (!held) knock(Math.abs(c.vx), false);
      c.vx = 0;
    }
    // A rider goes where its lid goes, cell for cell, as the game moves them (`ctx.carry`).
    if (c.ridden && cellOf(c.x) !== from) ctx.carry(cellOf(c.x) - from);
    c.out = c.afloat ? 1 : 0;
  },
  solids: (c, put) => put(Math.round(c.x / CELL), Math.round(c.y / CELL), CRATE.w / CELL, CRATE.h / CELL, SOLID_PLAYER),
  // Worked without the liquid, as tools/reach.mjs needs: a crate does nothing a level depends on,
  // and is left where it is. Its readings are none, so it rests on whatever is under it.
  work: () => ({}),
};
