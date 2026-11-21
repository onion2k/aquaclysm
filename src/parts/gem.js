// A gem, at { x, y }, the middle of it in level pixels. It is taken when the player's box comes
// within `T.gemReach` of that, once, and counted with the level's other gems. `gold` marks the
// one that is more than a gem, for the drawing; it is counted as any gem is. Its `out` is 1
// once it is taken.
//
// While the player holds the magnet (`ctx.kit.has('magnet')`), a gem within `MAGNET.reach` of
// the middle of the player drifts to them, faster as it nears, and is taken on touch as ever. It
// drifts only while the player could have flown to it and touched it themselves, from where they
// are and as they are moving, with the fuel they have left: two things are asked. First, that
// the way is clear: the player's box, slid in a line from where it is to the nearest place it
// would touch the gem, is clear of everything solid the whole way, so a gem never comes through
// a wall, a grate or a gap too narrow for the player. Second, that the jetpack could get them
// there: a flight is played out by the player's own numbers, burning towards the gem and steering
// at it, and it must touch the gem before it gives out, so a gem beyond the top of a flight stays
// where it is. And since a gem only ever moves straight towards the middle of the player, it never
// goes anywhere but towards where the player already is. Without the magnet it never moves.
//
//   { kind: 'gem', id, x, y, gold? }
import { T } from '../tuning.js';
import { CELL, SOLID_PLAYER } from '../levels/grid.js';

// The magnet's pull, in level pixels and pixels a second: how far it reaches from the middle of
// the player, and how fast a gem comes at the edge of that and at the player.
export const MAGNET = {
  reach: 44,
  slow: 30,
  fast: 240,
};

// How far inside a place a part hides a gem is to be, in pixels, on every side: the glints it throws up fly 5 pixels from
// it (`gemGlint` in src/effects/gem.js), and only what is inside the place is held back until the part says otherwise.
const INSET = 6;

const near = { x: 0, y: 0, w: 0, h: 0 };
const nearOf = (m) => {
  near.x = m.x - T.gemReach;
  near.y = m.y - T.gemReach;
  near.w = T.gemReach * 2;
  near.h = T.gemReach * 2;
  return near;
};
const overlaps = (x, y, r) => x < r.x + r.w && x + T.playerW > r.x && y < r.y + r.h && y + T.playerH > r.y;

const towards = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

// Whether the way from the player to the gem is clear: their box, moved a cell at a time from
// where it is in a line to the nearest place it would touch the gem, is clear of everything solid
// at every step.
function inLine(m, p, ctx) {
  const box = nearOf(m);
  const tx = towards(p.x, box.x - T.playerW + 0.01, box.x + box.w - 0.01);
  const ty = towards(p.y, box.y - T.playerH + 0.01, box.y + box.h - 0.01);
  const n = Math.max(1, Math.ceil(Math.hypot(tx - p.x, ty - p.y) / CELL));
  for (let i = 0; i <= n; i++) if (!ctx.fits(p.x + ((tx - p.x) * i) / n, p.y + ((ty - p.y) * i) / n)) return false;
  return true;
}

// Whether the jetpack could get the player to the gem from how they are now: a flight played out
// by the player's own rule and numbers, with no walls, burning while the gem is above them or
// they are sinking past it, steering at it, until it touches or the time a full tank takes and a
// fall after it are up. It is as generous as the controls are and no more: what it reaches, a
// player could have flown to.
function inFlight(m, p, ctx) {
  const box = nearOf(m);
  const pack = ctx.pack;
  const dt = ctx.dt || T.step;
  let { x, y, vx, vy, fuel } = p;
  let ground = p.onGround;
  const steps = Math.ceil((T.fuelSeconds * pack.fuelSeconds + 1) / dt);
  for (let i = 0; i <= steps; i++) {
    if (overlaps(x, y, box)) return true;
    const dir = x + T.playerW <= box.x ? 1 : x >= box.x + box.w ? -1 : 0;
    vx = dir ? towards(vx + dir * (ground ? T.accelGround : T.accelAir) * dt, -T.maxRun, T.maxRun) : vx;
    const low = y >= box.y + box.h;
    const sinking = !(y + T.playerH <= box.y) && vy > 0;
    const burn = (low || sinking) && fuel > 0;
    if (ground && !burn) vy = 0;
    else {
      ground = false;
      vy += T.gravity * dt;
      if (burn) {
        vy -= T.thrust * pack.thrust * dt;
        fuel = Math.max(0, fuel - dt / (T.fuelSeconds * pack.fuelSeconds));
      }
      vy = towards(vy, -T.maxRise * pack.maxRise, T.maxFall);
    }
    x += vx * dt;
    y += vy * dt;
  }
  return false;
}

// Whether a player's box with its top left at level pixels (x, y) is clear of everything solid to them, by a level's mask as it is built.
function fitsIn(look, x, y) {
  for (let cy = Math.floor(y / CELL); cy * CELL < y + T.playerH; cy++) for (let cx = Math.floor(x / CELL); cx * CELL < x + T.playerW; cx++) if (look.mask(cx, cy) & SOLID_PLAYER) return false;
  return true;
}

// Where a player could stand clear of a hidden place and have a gem beyond it drawn to them through it, or null: every place a cell
// apart within the magnet's reach of the gem is asked what `inLine` asks in the game, and whether the way crosses the place. It
// does not ask `inFlight`: a player may be on a leaf, a pan or a column of water the level's tiles do not show.
function drawnThrough(def, box, look) {
  const touches = (x, y) => x < box.x + box.w && x + T.playerW > box.x && y < box.y + box.h && y + T.playerH > box.y;
  const near = nearOf(def);
  const x0 = Math.floor((def.x - MAGNET.reach - T.playerW) / CELL) * CELL;
  const y0 = Math.floor((def.y - MAGNET.reach - T.playerH) / CELL) * CELL;
  for (let y = y0; y <= def.y + MAGNET.reach; y += CELL)
    for (let x = x0; x <= def.x + MAGNET.reach; x += CELL) {
      if (Math.hypot(x + T.playerW / 2 - def.x, y + T.playerH / 2 - def.y) > MAGNET.reach || touches(x, y) || !fitsIn(look, x, y)) continue;
      const tx = towards(x, near.x - T.playerW + 0.01, near.x + near.w - 0.01);
      const ty = towards(y, near.y - T.playerH + 0.01, near.y + near.h - 0.01);
      const n = Math.max(1, Math.ceil(Math.hypot(tx - x, ty - y) / CELL));
      let through = false;
      let clear = true;
      for (let i = 0; i <= n && clear; i++) {
        const px = x + ((tx - x) * i) / n;
        const py = y + ((ty - y) * i) / n;
        clear = fitsIn(look, px, py);
        through ||= touches(px, py);
      }
      if (clear && through) return { x, y };
    }
  return null;
}

export default {
  // A made-up one, for the tools that build a level of every kind: in the air. Moved, it is taken,
  // which is quiet; it glints as it is.
  sample: {
    size: [3, 3],
    make: (r) => [{ kind: 'gem', id: r.id('gem'), x: r.X + 12, y: r.Y + 12 }],
    move: (m, k) => Object.assign(m, { taken: k > 0, out: k > 0 ? 1 : 0 }),
    quiet: (m) => (m.taken = true),
    lively: (m) => (m.taken = false),
  },
  // What its builders learnt, as rules, of a gem in a place a part hides (`look.hidden`, a box in level pixels): with the
  // magnet it is drawn out to a player standing outside, if the open air outside the place is within `MAGNET.reach`, and
  // gives the place away; and its glints fly out of the place if it is nearer the edge than `INSET`, and give it away too.
  // And of a gem beyond such a place, where only the way in is hidden: it is drawn out through the place just the same.
  lint(def, level, look) {
    const said = [];
    if (!Number.isFinite(def.x) || !Number.isFinite(def.y)) return said;
    for (const { id, box } of look.hidden()) {
      if (def.x < box.x || def.x >= box.x + box.w || def.y < box.y || def.y >= box.y + box.h) {
        // A gem beyond the place, in sight or not (level ten's golden gem, in a chamber whose way in alone was covered, came out through the
        // rock to a player on the vine's leaf level with it, 2026-11-21): the way to it must not lie through the place from within the magnet's reach.
        const from = drawnThrough(def, box, look);
        if (from) said.push(`the gem "${def.id}" at ${def.x}, ${def.y} would be drawn by the magnet through the place the part "${id}" hides, to a player standing outside it at ${from.x}, ${from.y}: it would be taken with the place not found; put it further than the magnet reaches (${MAGNET.reach}) from the air outside the way in, or round a corner from it`);
        continue;
      }
      const at = `the gem "${def.id}" at ${def.x}, ${def.y}, in the place the part "${id}" hides`;
      const inset = Math.min(def.x - box.x, box.x + box.w - def.x, def.y - box.y, box.y + box.h - def.y);
      if (inset < INSET) said.push(`${at}, is ${Math.round(inset)} pixels from the edge of it, where a glint it throws can leave it (${INSET} is the least): sparks are held back only inside the place, so put the gem further in, or make the place bigger (a nook's floor and end wall belong in it)`);
      const reach = Math.ceil(MAGNET.reach / CELL) + 1;
      const gx = Math.floor(def.x / CELL);
      const gy = Math.floor(def.y / CELL);
      const cells = [box.x / CELL, box.y / CELL, (box.x + box.w) / CELL, (box.y + box.h) / CELL];
      let least = Infinity;
      for (let cy = gy - reach; cy <= gy + reach; cy++)
        for (let cx = gx - reach; cx <= gx + reach; cx++) {
          if ((cx >= cells[0] && cx < cells[2] && cy >= cells[1] && cy < cells[3]) || look.mask(cx, cy) & SOLID_PLAYER) continue;
          const dx = Math.max(cx * CELL - def.x, 0, def.x - (cx + 1) * CELL);
          const dy = Math.max(cy * CELL - def.y, 0, def.y - (cy + 1) * CELL);
          least = Math.min(least, Math.hypot(dx, dy));
        }
      if (least < MAGNET.reach) said.push(`${at}, is ${Math.round(least)} pixels from the open air outside it, which is within the magnet's reach (${MAGNET.reach}): with the magnet it would be drawn out and give the place away; put it further in`);
    }
    return said;
  },
  // The magnet's pull, lent to the tuning panel at `rules.magnet`.
  knobs: { magnet: MAGNET },
  // Its count is kept by the game as `game.tally.gems`, so the readouts can say so many of so many.
  tally: 'gems',
  events: {
    gem: '{x, y, got} a gem was picked up',
    drift: '{x, y, d} a gem began to drift to the player, from d pixels away',
  },
  // `drifting` is whether the magnet has it this step, which the drawing and the sparks follow.
  create: (def) => ({ ...def, taken: false, drifting: false }),
  // Asked each step, so that the reach in `src/tuning.js` can be changed while the game runs. A
  // box is looked at once and let go, so every gem's is the same object, filled in afresh: there
  // are many gems, and a new box for each, every step, is work for nothing.
  box: nearOf,
  touch(m, player, ctx) {
    if (m.taken) return;
    m.taken = true;
    m.drifting = false;
    m.out = 1;
    ctx.emit({ type: 'gem', x: m.x, y: m.y, got: ctx.score(), id: m.id });
  },
  // The magnet's pull, after the player has moved. Without the magnet this is nothing at all, so
  // a run without it is the run it always was.
  after(m, ctx) {
    if (m.taken || !ctx.kit.has('magnet')) return;
    const p = ctx.player;
    const dx = p.x + T.playerW / 2 - m.x;
    const dy = p.y + T.playerH / 2 - m.y;
    const d = Math.hypot(dx, dy);
    const pulled = d > 0 && d <= MAGNET.reach && inLine(m, p, ctx) && inFlight(m, p, ctx);
    if (pulled && !m.drifting) ctx.emit({ type: 'drift', x: m.x, y: m.y, d, id: m.id });
    m.drifting = pulled;
    if (!pulled) return;
    const speed = MAGNET.slow + (MAGNET.fast - MAGNET.slow) * (1 - d / MAGNET.reach);
    const go = Math.min(d, speed * ctx.dt);
    m.x += (dx / d) * go;
    m.y += (dy / d) * go;
  },
};
