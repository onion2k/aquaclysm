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
import { CELL } from '../levels/grid.js';

// The magnet's pull, in level pixels and pixels a second: how far it reaches from the middle of
// the player, and how fast a gem comes at the edge of that and at the player.
export const MAGNET = {
  reach: 44,
  slow: 30,
  fast: 240,
};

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
