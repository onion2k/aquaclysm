// A raft: a deck that floats up a shaft as high as its `vessel`, a box of tiles, is full. It is
// solid to the player and not to the water it floats on. Its def is its top-left corner at
// rest and its size, in pixels, and `travel`, how far it rises when the vessel is full; the
// def is kept as `rest`, because `y` is where the deck is now. Its `out` is how far it has
// risen, from 0 to 1.
//
//   { kind: 'raft', id, x, y, w, h, travel, vessel: { x, y, w, h } }
import { TILE, CELL, CPT, SOLID_PLAYER } from '../levels/grid.js';
import { T } from '../tuning.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const vesselOf = (r) => [r.rest.vessel.x * CPT, r.rest.vessel.y * CPT, (r.rest.vessel.x + r.rest.vessel.w) * CPT, (r.rest.vessel.y + r.rest.vessel.h) * CPT];
const overlaps = (p, r) => p.x < r.x + r.w && p.x + T.playerW > r.x && p.y < r.y + r.h && p.y + T.playerH > r.y;

// Where a raft's deck is when it has risen this far: on a cell, because that is where it is solid.
export const raftTop = (rest, rise) => Math.round((rest.y - rise) / CELL) * CELL;

// A raft floats as high as its vessel is full. It is handed only what it needs: the raft, its
// def (`rest`), the particles last counted in its vessel, the player, and `fits(x, y)`, which
// says whether the player's box is clear of everything solid there. It moves the raft and
// nothing else; the mask is restamped from `r.y` afterwards, and a raft that lands on the
// player is left to the game, which puts the player back in a free spot.
//
// The reading is late and it flickers, so it is smoothed, and the raft goes after it at its own
// slow pace and only once it is off by more than a little: a raft that chased every reading
// would shake whoever stands on it. Being late does not matter here: the vessel does not move,
// so a late reading is still of the right box, and a fifth of a second is nothing to a raft
// that takes three seconds or more to rise.
export function floatRaft(r, rest, count, player, fits, dt) {
  const read = clamp((count - T.raftEmpty) / (T.raftFull - T.raftEmpty), 0, 1);
  r.fill += (read - r.fill) * Math.min(1, dt / T.raftSmooth);
  // Empty and full are steady readings, so the last hair of the way to either is taken at once
  // and the raft comes to rest on its floor or at the top of its travel, not a hair short.
  const ended = read === 0 || read === 1;
  if (ended && Math.abs(read - r.fill) < 0.004) r.fill = read;
  const target = r.fill * rest.travel;
  const off = target - r.rise;
  // Once it has set off it goes all the way to where the reading then says.
  if (!r.moving && Math.abs(off) <= (ended ? 0 : T.raftSlack)) return;
  r.moving = true;
  const next = off > 0 ? Math.min(target, r.rise + T.raftUp * dt) : Math.max(target, r.rise - T.raftDown * dt);
  const top = raftTop(rest, next);
  if (top !== r.y && overlaps(player, { x: r.x, y: top, w: r.w, h: r.h })) {
    // It does not come down onto a player who is under it, and it does not lift one who has no
    // room over their head: it waits where it is, still meaning to go, until they have moved.
    if (off < 0 || !fits(player.x, top - T.playerH)) return;
  }
  r.rise = next;
  r.y = top;
  r.moving = next !== target;
}

export default {
  // A made-up one, for the tools that build a level of every kind: a raft on the floor of its
  // shaft. Moved, it is at the top of its travel.
  sample: {
    size: [7, 19],
    make: (r) => [{ kind: 'raft', id: r.id('raft'), x: (r.x + 1) * r.tile, y: r.floor - 4, w: 24, h: 4, travel: 10 * r.tile, vessel: { x: r.x + 1, y: r.y + 2, w: 5, h: 17 } }],
    move: (raft, k) => Object.assign(raft, { rise: raft.rest.travel * k, y: raftTop(raft.rest, raft.rest.travel * k), out: k }),
  },
  // What its builders learnt (level fourteen's first tank laid 2,016 particles over a raft that is at the top of its travel only when its vessel reads
  // 2,080): what feeds its vessel is some source's water, and it holds more than the raft reads full at, by a twentieth for what lies about the floor.
  lint(r, level, look) {
    const v = r.vessel;
    if (!v) return [];
    const at = `the raft "${r.id}" at tile ${Math.round(r.x / TILE)}, ${Math.round(r.y / TILE)}`;
    const fed = look.feeds(vesselOf({ rest: r }));
    if (!fed.sources.length) return [`${at} has a vessel fed by nothing: no source's water, let go, comes into it, so the raft never rises; put a tank's mouth over it, or lead water to it`];
    if (fed.holds < T.raftFull * 1.05) return [`${at} reads full, and is at the top of its travel, only at ${T.raftFull} particles in its vessel, and what feeds it (${fed.sources.map((s) => `"${s.id}"`).join(' and ')}) holds ${fed.holds}: it would rise short of its top; lay more water, a bigger tank`];
    return [];
  },
  create: (def) => ({ x: def.x, y: raftTop(def, 0), w: def.w, h: def.h, rise: 0, fill: 0, moving: false, rest: def }),
  // All of the shaft, so that water still falling counts as risen.
  probes: (r) => [vesselOf(r)],
  // Water frozen in the shaft holds the raft where it floated, though no sensor counts a frozen
  // particle: each cell of ice in the shaft is a resting cell of water.
  step(r, ctx) {
    floatRaft(r, r.rest, ctx.readings[0][0] + ctx.ice(vesselOf(r)) * T.rest, ctx.player, ctx.fits, ctx.dt);
    r.out = r.rise / r.rest.travel;
  },
  solids: (r, put) => put(Math.round(r.x / CELL), Math.round(r.y / CELL), Math.round(r.w / CELL), Math.round(r.h / CELL), SOLID_PLAYER),
  // Worked without the liquid, as tools/reach.mjs needs: at the top of its travel, its vessel
  // reading full, and the water standing a cell under the deck there, at the brim, which is
  // how the real liquid has it.
  work(r) {
    const v = r.rest.vessel;
    Object.assign(r, { rise: r.rest.travel, fill: 1, y: raftTop(r.rest, r.rest.travel) });
    return {
      readings: [[T.raftFull, 0, 0]],
      water: { x0: v.x * TILE, x1: (v.x + v.w) * TILE, surface: raftTop(r.rest, r.rest.travel) + CELL, bed: (v.y + v.h) * TILE },
    };
  },
};
