// An improvement to collect: a gift on a plinth at { x, y }, the middle of the gift in level
// pixels, taken when the player's box comes within `UPGRADE.reach` of that, as a gem is. Taking
// it hands the player its gift for the rest of the run and says so. A gift the player already
// holds (one the level assumes, or one taken from another plinth) is not on its plinth: the
// plinth stands empty and touching it does nothing. Its `out` is 1 once it is taken or empty.
//
//   { kind: 'upgrade', id, x, y, gift: 'twin' | 'magnet' | 'frost' }
//
// The plinth is drawn standing under the gift with its foot 14 pixels below { x, y }
// (`PLINTH_FOOT` in its picture), so a level puts y 14 pixels above the floor it stands on.
//
// What each gift does is said here and nowhere else: the twin burner changes the jetpack, and
// only through the game's `pack`, which holds multiples of T's numbers, so the tuning panel still
// reaches the player at once; the magnet and the frost coil change nothing here, and are read by
// the kinds they are for (a gem drifts when `ctx.kit.has('magnet')`, the freeze tool is there
// when `ctx.kit.has('frost')`). A gift only ever adds, so holding one can never leave the
// player stuck where they would not have been without it.

// Each gift, by its name: what it multiplies the pack's numbers by. A gift with none is held and
// read by another kind.
export const GIFTS = {
  // The twin burner: the tank lasts 1.6 times as long and the pack climbs a little faster, which
  // is what lets a level put a chimney beyond the plain pack and a twin burner at its foot.
  twin: { fuelSeconds: 1.6, thrust: 1.1, maxRise: 1.15 },
  // The magnet: gems within reach drift to the player. The gem's rule does it.
  magnet: {},
  // The frost coil: the freeze tool. The tool's own kind does it.
  frost: {},
};

export const UPGRADE = {
  // How near the player's box must come to the gift's middle to take it, in level pixels: a
  // little more than a gem's, since a gift stands on its plinth and is flown down onto.
  reach: 6,
};

// What holding a gift does to the jetpack, done once for each gift held.
function strengthen(pack, gift) {
  for (const [key, by] of Object.entries(GIFTS[gift] ?? {})) pack[key] *= by;
}

const near = { x: 0, y: 0, w: 0, h: 0 };

export default {
  // A made-up one, for the tools that build a level of every kind: the twin burner on its plinth.
  // Moved, it is taken, which is quiet.
  sample: {
    size: [4, 5],
    make: (r) => [{ kind: 'upgrade', id: r.id('upgrade'), x: r.X + 16, y: r.floor - 14, gift: 'twin' }],
    move: (u, k) => Object.assign(u, { taken: k > 0, out: k > 0 ? 1 : 0 }),
    quiet: (u) => (u.taken = true),
    lively: (u) => (u.taken = false),
  },
  // What each gift multiplies, and how near the player must come to take one, lent to the tuning
  // panel at `rules.gifts` and `rules.pickup`.
  knobs: { gifts: GIFTS, pickup: UPGRADE },
  events: { upgrade: '{x, y, gift} a gift was picked up, and is held from now on' },
  create(def, level) {
    if (!Object.hasOwn(GIFTS, def.gift)) throw new Error(`level "${level?.id ?? 'unnamed'}": the upgrade "${def.id}" gives "${def.gift}", and the gifts are ${Object.keys(GIFTS).join(', ')}`);
    // `at` is the game's clock when it was taken, for the readouts to name the gift for a moment.
    return { ...def, taken: false, at: null };
  },
  // The gifts the level assumes are held from the first step: `game.kit` already has them, and
  // here the jetpack is given what they do, once each. A plinth whose gift is held stands empty.
  begin(game) {
    for (const gift of game.kit) strengthen(game.pack, gift);
    for (const part of game.parts) if (part.kind === 'upgrade' && game.kit.has(part.gift)) Object.assign(part, { taken: true, out: 1 });
  },
  box(u) {
    near.x = u.x - UPGRADE.reach;
    near.y = u.y - UPGRADE.reach;
    near.w = UPGRADE.reach * 2;
    near.h = UPGRADE.reach * 2;
    return near;
  },
  touch(u, player, ctx) {
    if (u.taken) return;
    u.taken = true;
    u.out = 1;
    // A gift already held is not given twice: the twin burner on two plinths is one twin burner.
    if (ctx.kit.has(u.gift)) return;
    ctx.kit.add(u.gift);
    strengthen(ctx.pack, u.gift);
    u.at = ctx.time;
    ctx.emit({ type: 'upgrade', x: u.x, y: u.y, gift: u.gift, id: u.id });
  },
};
